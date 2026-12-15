import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../ui/Button';

interface Props {
  tallas: string[];
  setTallas: (tallas: string[]) => void;
}

export const TallasProducto: React.FC<Props> = ({ tallas, setTallas }) => {
  const [nuevaTalla, setNuevaTalla] = useState('');

  const handleAddTalla = () => {
    const t = nuevaTalla.trim().toUpperCase();
    if (!t) return;
    if (!tallas.includes(t)) {
      setTallas([...tallas, t]);
    }
    setNuevaTalla('');
  };

  const handleRemoveTalla = (tallaToRemove: string) => {
    setTallas(tallas.filter((t) => t !== tallaToRemove));
  };

  return (
    <div className="pt-2">
      <label className="block text-xs font-semibold uppercase tracking-wider text-[#1C1917] mb-2">
        Tallas disponibles en inventario
      </label>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {tallas.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1.5 bg-[#1C1917] text-white px-3 py-1 rounded-[4px] text-xs font-medium select-none"
          >
            <span>{t}</span>
            <button
              type="button"
              onClick={() => handleRemoveTalla(t)}
              className="hover:text-red-300 transition-colors"
              aria-label={`Quitar talla ${t}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}
        {tallas.length === 0 && (
          <span className="text-xs text-[#57534E] italic">Sin tallas asignadas</span>
        )}
      </div>

      {/* Input Agregar Talla */}
      <div className="flex items-center gap-2 max-w-xs">
        <input
          type="text"
          value={nuevaTalla}
          onChange={(e) => setNuevaTalla(e.target.value)}
          placeholder="Ej. XS, XXL, Bespoke"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddTalla();
            }
          }}
          className="flex-1 bg-white rounded-[4px] border border-[#E7E0D6] px-3 py-1.5 text-xs text-[#1C1917] outline-none focus:border-[#9F1D3A]"
        />
        <Button type="button" variant="outline" size="sm" onClick={handleAddTalla} leftIcon={<Plus className="w-3.5 h-3.5" />}>
          Agregar
        </Button>
      </div>
    </div>
  );
};
