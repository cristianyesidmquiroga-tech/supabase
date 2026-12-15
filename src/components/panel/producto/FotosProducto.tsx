import React, { useState } from 'react';
import { Trash2, UploadCloud } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../../lib/supabaseClient';
import { FotografiaProducto } from '../../../types';
import { useToast } from '../../ui/Toast';

interface Props {
  id?: string;
  nombre: string;
  esSuperadmin: boolean;
  fotografias: FotografiaProducto[];
  setFotografias: React.Dispatch<React.SetStateAction<FotografiaProducto[]>>;
}

export const FotosProducto: React.FC<Props> = ({ id, nombre, esSuperadmin, fotografias, setFotografias }) => {
  const { showToast } = useToast();
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const handleSetPrincipalPhoto = (photoId: string) => {
    setFotografias((prev) =>
      prev.map((f) => ({
        ...f,
        es_principal: f.id === photoId,
      }))
    );
  };

  const handleRemovePhoto = (photoId: string) => {
    // Only superadmin can remove photos per Section 6.3
    if (!esSuperadmin) {
      showToast('error', 'Solo el Superadmin tiene permisos para eliminar fotografías de archivo.');
      return;
    }
    setFotografias((prev) => prev.filter((f) => f.id !== photoId));
  };

  // Mock upload or real upload to Supabase storage 'catalogo'
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'La imagen supera el límite permitido de 5 MB.');
      return;
    }

    setUploadProgress(15);
    const progressTimer = setInterval(() => {
      setUploadProgress((prev) => {
        if (!prev) return 15;
        if (prev >= 90) {
          clearInterval(progressTimer);
          return 90;
        }
        return prev + 25;
      });
    }, 200);

    try {
      const prodId = id || `new-${Date.now()}`;
      const ext = file.name.split('.').pop() || 'webp';
      const path = `productos/${prodId}/${Math.random().toString(36).substring(2, 9)}.${ext}`;

      let publicUrl = URL.createObjectURL(file);

      if (isSupabaseConfigured && supabase) {
        const { error: uploadError } = await supabase.storage.from('catalogo').upload(path, file);
        if (uploadError) {
          throw uploadError;
        }
        publicUrl = supabase.storage.from('catalogo').getPublicUrl(path).data.publicUrl;
      }

      clearInterval(progressTimer);
      setUploadProgress(100);

      const nuevaFoto: FotografiaProducto = {
        id: `photo-${Date.now()}`,
        producto_id: prodId,
        ruta_base: path,
        texto_alternativo: `Fotografía de ${nombre || 'prenda atelier'}`,
        es_principal: fotografias.length === 0,
        orden: fotografias.length + 1,
        url_publica: publicUrl,
      };

      setFotografias((prev) => [...prev, nuevaFoto]);
      showToast('success', 'Fotografía cargada con éxito.');
    } catch (err: unknown) {
      clearInterval(progressTimer);
      showToast('error', err instanceof Error ? err.message : 'Error al subir fotografía.');
    } finally {
      setTimeout(() => setUploadProgress(null), 800);
    }
  };

  return (
    <div className="bg-white rounded-[12px] border border-[#E7E0D6] p-7 shadow-xs">
      <h2 className="font-display text-lg font-semibold text-[#1C1917] mb-1">
        Fotografía Editorial & Lookbook
      </h2>
      <p className="text-xs text-[#57534E] mb-5">
        Proporción 3:4 recomendada con iluminación suave natural (máx 5MB).
      </p>

      {/* Upload Zone */}
      <label className="border-2 border-dashed border-[#E7E0D6] hover:border-[#9F1D3A] transition-colors rounded-[8px] p-6 text-center bg-[#FAF7F2]/50 flex flex-col items-center justify-center cursor-pointer group">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileUpload}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-full bg-white border border-[#E7E0D6] flex items-center justify-center text-[#57534E] group-hover:text-[#9F1D3A] group-hover:border-[#9F1D3A] transition-all mb-3 shadow-xs">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold text-[#1C1917] mb-1">
          Arrastra aquí la fotografía o haz clic
        </p>
        <p className="text-[10px] text-[#57534E] uppercase tracking-wider">
          PNG, WEBP O JPG HASTA 5MB
        </p>
      </label>

      {/* Progress bar */}
      {uploadProgress !== null && (
        <div className="mt-4 pt-3 border-t border-[#FAF7F2]">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-[#1C1917] font-medium">Subiendo fotografía...</span>
            <span className="font-semibold text-[#9F1D3A]">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-[#FAF7F2] h-1.5 rounded-full overflow-hidden border border-[#E7E0D6]">
            <div
              className="bg-[#9F1D3A] h-full rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Gallery of active thumbnails */}
      <div className="mt-6 pt-5 border-t border-[#E7E0D6]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1917] mb-3">
          Secuencia de lookbook ({fotografias.length} vistas)
        </h3>

        {fotografias.length === 0 ? (
          <p className="text-xs text-[#57534E] italic">No hay fotografías cargadas aún.</p>
        ) : (
          <div className="space-y-3">
            {fotografias.map((foto, idx) => (
              <div
                key={foto.id}
                className="flex items-center gap-3 p-2.5 rounded-[4px] border border-[#E7E0D6] bg-white hover:border-[#1C1917]/30 transition-all"
              >
                <div className="relative w-14 h-18 shrink-0 bg-[#FAF7F2] rounded-[2px] overflow-hidden border border-[#E7E0D6]">
                  {foto.url_publica ? (
                    <img
                      src={foto.url_publica}
                      alt={foto.texto_alternativo}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#FAF7F2]" />
                  )}
                  {foto.es_principal && (
                    <span className="absolute bottom-0 inset-x-0 bg-[#9F1D3A] text-white text-[8px] font-semibold text-center py-0.5 tracking-wider uppercase">
                      Principal
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <input
                    type="text"
                    value={foto.texto_alternativo}
                    onChange={(e) => {
                      const newAlt = e.target.value;
                      setFotografias((prev) =>
                        prev.map((f) => (f.id === foto.id ? { ...f, texto_alternativo: newAlt } : f))
                      );
                    }}
                    placeholder="Texto alternativo accesible"
                    className="w-full text-xs text-[#1C1917] border border-[#E7E0D6] rounded-[2px] px-2 py-1 focus:border-[#9F1D3A] outline-none"
                  />
                  <div className="flex items-center justify-between text-[10px] text-[#57534E]">
                    <span>Posición #{idx + 1} en slider</span>
                    {!foto.es_principal && (
                      <button
                        type="button"
                        onClick={() => handleSetPrincipalPhoto(foto.id)}
                        className="text-[#9F1D3A] hover:underline font-semibold"
                      >
                        Marcar Principal
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete photo: strictly for Superadmin */}
                {esSuperadmin && (
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(foto.id)}
                    className="text-[#57534E] hover:text-[#B91C1C] transition-colors p-1"
                    title="Eliminar imagen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
