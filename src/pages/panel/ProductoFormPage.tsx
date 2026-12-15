import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Trash2, AlertCircle, Info } from 'lucide-react';
import { useRol } from '../../hooks/useRol';
import { useProductos } from '../../hooks/useProductos';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { FotografiaProducto } from '../../types';
import { PanelLayout } from '../../components/panel/PanelLayout';
import { SinPermiso } from '../../components/panel/SinPermiso';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { TallasProducto } from '../../components/panel/producto/TallasProducto';
import { FotosProducto } from '../../components/panel/producto/FotosProducto';
import { VisibilidadProducto } from '../../components/panel/producto/VisibilidadProducto';

export const ProductoFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const { puede, esSuperadmin, esTrabajador } = useRol();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const { productos, categorias, refetch } = useProductos({ soloActivos: false });

  // Form states
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState<string>('');
  const [categoriaId, setCategoriaId] = useState('');
  const [tallas, setTallas] = useState<string[]>(['S', 'M', 'L']);
  const [activo, setActivo] = useState(true);
  const [destacado, setDestacado] = useState(false);
  const [stockActual, setStockActual] = useState<number>(0);
  const [stockMinimo, setStockMinimo] = useState<number>(0);

  // Photos
  const [fotografias, setFotografias] = useState<FotografiaProducto[]>([]);

  // Validation
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  // Delete dialog
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load existing product if editing
  useEffect(() => {
    if (isEditing && id) {
      const prod = productos.find((p) => p.id === id);
      if (prod) {
        setNombre(prod.nombre);
        setDescripcion(prod.descripcion || '');
        setPrecio(prod.precio !== null && prod.precio !== undefined ? String(prod.precio) : '');
        setCategoriaId(prod.categoria_id);
        setTallas(prod.tallas || []);
        setActivo(prod.activo);
        setDestacado(prod.destacado);
        setStockActual(prod.stock_actual);
        setStockMinimo(prod.stock_minimo);
        setFotografias(prod.fotografias_producto || []);
      }
    } else {
      // Default to first category if creating
      if (categorias.length > 0 && !categoriaId) {
        setCategoriaId(categorias[0].id);
      }
    }
  }, [isEditing, id, productos, categorias]);

  // Authorization check: Trabajador cannot create or edit
  if (esTrabajador || !puede('crear_producto')) {
    return (
      <PanelLayout breadcrumbs={[{ label: 'Productos', href: '/equipo/productos' }, { label: isEditing ? 'Editar' : 'Crear' }]}>
        <SinPermiso accion="crear o editar prendas del atelier" />
      </PanelLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const nuevosErrores: Record<string, string> = {};
    if (!nombre.trim()) {
      nuevosErrores.nombre = 'El título editorial es obligatorio para la indexación de boutique.';
    } else if (nombre.trim().length < 2 || nombre.trim().length > 140) {
      nuevosErrores.nombre = 'El nombre debe tener entre 2 y 140 caracteres.';
    }

    if (!descripcion.trim()) {
      nuevosErrores.descripcion = 'La descripción de atelier & composición es requerida.';
    } else if (descripcion.trim().length > 600) {
      nuevosErrores.descripcion = 'La descripción no debe exceder 600 caracteres.';
    }

    if (!categoriaId) {
      nuevosErrores.categoria_id = 'Seleccione una categoría editorial.';
    }

    let parsedPrecio: number | null = null;
    if (precio.trim()) {
      const p = Number(precio.replace(/\D/g, ''));
      if (isNaN(p) || p < 0) {
        nuevosErrores.precio = 'Ingrese un precio válido.';
      } else {
        parsedPrecio = p;
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      showToast('error', 'Por favor corrija los campos requeridos.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      showToast('error', 'Supabase no está configurado. No se puede guardar la prenda.');
      return;
    }

    setErrores({});
    setGuardando(true);

    try {
      if (isEditing && id) {
          // Update product
          const { error: updErr } = await supabase
            .from('productos')
            .update({
              nombre: nombre.trim(),
              descripcion: descripcion.trim(),
              precio: parsedPrecio,
              categoria_id: categoriaId,
              tallas,
              activo,
              destacado,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id);

          if (updErr) throw updErr;

          // Update photo alt texts
          for (const foto of fotografias) {
            if (foto.id.startsWith('photo-')) {
              await supabase.from('fotografias_producto').insert([
                {
                  producto_id: id,
                  ruta_base: foto.ruta_base,
                  texto_alternativo: foto.texto_alternativo,
                  es_principal: foto.es_principal,
                  orden: foto.orden,
                },
              ]);
            } else {
              await supabase
                .from('fotografias_producto')
                .update({
                  texto_alternativo: foto.texto_alternativo,
                  es_principal: foto.es_principal,
                  orden: foto.orden,
                })
                .eq('id', foto.id);
            }
          }
        } else {
          // Insert new product
          const { data: newProd, error: insErr } = await supabase
            .from('productos')
            .insert([
              {
                nombre: nombre.trim(),
                descripcion: descripcion.trim(),
                precio: parsedPrecio,
                categoria_id: categoriaId,
                tallas,
                activo,
                destacado,
                stock_actual: 1,
                stock_minimo: 1,
              },
            ])
            .select()
            .single();

          if (insErr) throw insErr;

          // Insert photos for the new product
          if (newProd && fotografias.length > 0) {
            for (const foto of fotografias) {
              await supabase.from('fotografias_producto').insert([
                {
                  producto_id: newProd.id,
                  ruta_base: foto.ruta_base,
                  texto_alternativo: foto.texto_alternativo,
                  es_principal: foto.es_principal,
                  orden: foto.orden,
                },
              ]);
            }
          }
        }

      showToast('success', isEditing ? 'Prenda actualizada con éxito.' : 'Nueva prenda catalogada con éxito.');
      await refetch();
      navigate('/equipo/productos');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Error al guardar la prenda.');
    } finally {
      setGuardando(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!id || !esSuperadmin) return;
    if (!isSupabaseConfigured || !supabase) {
      showToast('error', 'Supabase no está configurado. No se puede eliminar la prenda.');
      return;
    }
    setIsDeleting(true);
    try {
      const { error: delErr } = await supabase.from('productos').delete().eq('id', id);
      if (delErr) throw delErr;
      showToast('success', 'Prenda eliminada definitivamente del atelier.');
      await refetch();
      navigate('/equipo/productos');
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <PanelLayout
      breadcrumbs={[
        { label: 'Productos', href: '/equipo/productos' },
        { label: isEditing ? `Editar #${id?.slice(0, 6)}` : 'Nueva Prenda' },
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-8 pb-24">
        {/* Header Page Title & Mode Badge */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E7E0D6] pb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl md:text-3xl font-bold text-[#1C1917] tracking-tight">
                {isEditing ? 'Editar Producto' : 'Crear Producto'}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-[#DCFCE7] text-[#166534] border border-[#166534]/20">
                {esSuperadmin ? 'Superadmin Mode' : 'Supervisor Mode'}
              </span>
            </div>
            <p className="text-xs md:text-sm text-[#57534E] mt-1.5 max-w-2xl leading-relaxed">
              Ficha técnica y curaduría de la prenda destinada a exhibición editorial en boutique online y gestión directa de pedidos concierge.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#57534E] italic font-serif">
              SKU: {isEditing && id ? `VSH-2026-${id.slice(0, 4).toUpperCase()}` : 'Autogenerado'}
            </span>
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* COLUMN 1: DATOS DE LA PRENDA (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-[12px] border border-[#E7E0D6] p-7 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-[#FAF7F2] mb-6">
                <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                  Especificaciones Técnicas
                </h2>
                <span className="text-[11px] text-[#57534E]">* Campos obligatorios para indexación</span>
              </div>

              <div className="space-y-5">
                {/* Nombre de la prenda */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917] mb-1.5" htmlFor="prod-nombre">
                    Nombre de la prenda <span className="text-[#9F1D3A]">*</span>
                  </label>
                  <input
                    id="prod-nombre"
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Sobretodo Chesterfield Lana Virgen"
                    className={`w-full bg-white rounded-[4px] border px-3.5 py-2.5 text-xs text-[#1C1917] placeholder-[#57534E]/60 outline-none transition-all ${
                      errores.nombre
                        ? 'border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/20'
                        : 'border-[#E7E0D6] focus:border-[#9F1D3A] focus:ring-2 focus:ring-[#9F1D3A]/20'
                    }`}
                  />
                  {errores.nombre && (
                    <p className="text-xs text-[#B91C1C] flex items-center gap-1 mt-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errores.nombre}</span>
                    </p>
                  )}
                </div>

                {/* Descripción de atelier */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917]" htmlFor="prod-desc">
                      Descripción de atelier & composición <span className="text-[#9F1D3A]">*</span>
                    </label>
                    <span className="text-[10px] text-[#57534E] font-mono">{descripcion.length} / 600</span>
                  </div>
                  <textarea
                    id="prod-desc"
                    rows={4}
                    required
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Describe el corte, caída, origen del tejido y recomendaciones de estilismo..."
                    className={`w-full bg-white rounded-[4px] border p-3 text-xs text-[#1C1917] placeholder-[#57534E]/60 outline-none leading-relaxed resize-none transition-all ${
                      errores.descripcion
                        ? 'border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/20'
                        : 'border-[#E7E0D6] focus:border-[#9F1D3A] focus:ring-2 focus:ring-[#9F1D3A]/20'
                    }`}
                  />
                  {errores.descripcion && (
                    <p className="text-xs text-[#B91C1C] mt-1">{errores.descripcion}</p>
                  )}
                  <p className="text-[11px] text-[#57534E] mt-1">
                    Nota editorial: Mantenga el vocabulario sobrio, enfocado en tactilidad y manufactura artesanal.
                  </p>
                </div>

                {/* Precio & Categoría Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Precio */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917] mb-1.5" htmlFor="prod-precio">
                      Precio unitario (COP)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-2.5 font-semibold text-[#9F1D3A] text-xs pointer-events-none select-none">
                        $
                      </span>
                      <input
                        id="prod-precio"
                        type="text"
                        value={precio}
                        onChange={(e) => setPrecio(e.target.value)}
                        placeholder="Ej. 480000 (Vacio = Consultar)"
                        className="w-full bg-white rounded-[4px] border border-[#E7E0D6] pl-8 pr-3.5 py-2.5 text-xs text-[#1C1917] font-semibold focus:border-[#9F1D3A] focus:ring-2 focus:ring-[#9F1D3A]/20 outline-none transition-all"
                      />
                    </div>
                    <p className="text-[10px] text-[#57534E] mt-1">
                      Dejar vacío mostrará 'Consultar precio' en vitrina.
                    </p>
                  </div>

                  {/* Categoría */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917] mb-1.5" htmlFor="prod-cat">
                      Categoría editorial <span className="text-[#9F1D3A]">*</span>
                    </label>
                    <select
                      id="prod-cat"
                      value={categoriaId}
                      onChange={(e) => setCategoriaId(e.target.value)}
                      className="w-full bg-white rounded-[4px] border border-[#E7E0D6] px-3.5 py-2.5 text-xs text-[#1C1917] focus:border-[#9F1D3A] focus:ring-2 focus:ring-[#9F1D3A]/20 outline-none transition-all cursor-pointer"
                    >
                      <option value="">Seleccione una categoría</option>
                      {categorias.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                    {errores.categoria_id && (
                      <p className="text-xs text-[#B91C1C] mt-1">{errores.categoria_id}</p>
                    )}
                  </div>
                </div>

                {/* Stock Info (Solo lectura en formulario per Section 4 & 6.4) */}
                {isEditing && (
                  <div className="p-3 bg-[#FAF7F2] border border-[#E7E0D6] rounded-[4px] flex items-center justify-between text-xs text-[#57534E]">
                    <span>Stock actual en inventario: <strong className="text-[#1C1917]">{stockActual} unidades</strong></span>
                    <span className="text-[10px] uppercase font-semibold text-[#8C7072]">Gestionado por módulo central</span>
                  </div>
                )}

                {/* Tallas disponibles */}
                <TallasProducto tallas={tallas} setTallas={setTallas} />

                {/* Advisory note */}
                <div className="p-3.5 rounded-[4px] bg-[#FEF3C7] border border-[#FDE68A] flex items-start gap-2.5 text-[#92400E] text-xs leading-relaxed">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#92400E]" />
                  <p>
                    Las prendas catalogadas se envían automáticamente al canal de WhatsApp Concierge con el SKU de atelier para responder a pedidos asistidos.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* COLUMN 2: MULTIMEDIA & VISIBILIDAD (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <FotosProducto
              id={id}
              nombre={nombre}
              esSuperadmin={esSuperadmin}
              fotografias={fotografias}
              setFotografias={setFotografias}
            />

            <VisibilidadProducto activo={activo} setActivo={setActivo} destacado={destacado} setDestacado={setDestacado} />
          </div>
        </div>

        {/* Fixed Docked Bottom Actions Bar */}
        <aside className="fixed bottom-0 left-0 md:left-60 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E0D6] py-3.5 px-6 md:px-8 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            {/* Left: Delete action for Superadmin when editing */}
            <div>
              {isEditing && esSuperadmin ? (
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center gap-1.5 text-[#B91C1C] hover:text-[#93000A] text-xs font-semibold px-3 py-2 rounded-[4px] hover:bg-[#FEE2E2] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar producto</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#57534E]">
                  {isEditing ? `ID: ${id?.slice(0, 8).toUpperCase()}` : 'Borrador nuevo'}
                </span>
              )}
            </div>

            {/* Right: Cancel & Save buttons */}
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" size="md" onClick={() => navigate('/equipo/productos')}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" size="md" isLoading={guardando} leftIcon={<Save className="w-4 h-4" />}>
                Guardar prenda
              </Button>
            </div>
          </div>
        </aside>
      </form>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <ConfirmDialog
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteProduct}
          title="Confirmar eliminación irreversible"
          message={`Esta acción eliminará "${nombre}" del catálogo público del atelier.`}
          confirmText="Eliminar definitivamente"
          requiredConfirmationText={nombre}
          isLoading={isDeleting}
        />
      )}
    </PanelLayout>
  );
};
