import React from 'react';

interface Props {
  activo: boolean;
  setActivo: (valor: boolean) => void;
  destacado: boolean;
  setDestacado: (valor: boolean) => void;
}

export const VisibilidadProducto: React.FC<Props> = ({ activo, setActivo, destacado, setDestacado }) => (
  <div className="bg-white rounded-[12px] border border-[#E7E0D6] p-7 shadow-xs">
    <h2 className="font-display text-lg font-semibold text-[#1C1917] mb-4">
      Visibilidad en Plataforma
    </h2>
    <div className="space-y-4">
      {/* Switch: Activo */}
      <div className="flex items-start justify-between py-2 border-b border-[#FAF7F2]">
        <div className="pr-4">
          <span className="text-xs font-semibold text-[#1C1917] block">Activo en catálogo público</span>
          <p className="text-[11px] text-[#57534E] mt-0.5">
            Visible en la vitrina pública para cotizaciones y pedidos vía WhatsApp.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          onClick={() => setActivo(!activo)}
          className={`w-11 h-6 rounded-full p-1 relative transition-colors duration-150 flex-shrink-0 cursor-pointer ${
            activo ? 'bg-[#9F1D3A]' : 'bg-[#E7E0D6]'
          }`}
        >
          <span
            className={`w-4 h-4 bg-white rounded-full block shadow-xs transition-transform duration-150 ${
              activo ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Switch: Destacado */}
      <div className="flex items-start justify-between py-2">
        <div className="pr-4">
          <span className="text-xs font-semibold text-[#1C1917] block">Prenda destacada en vitrina</span>
          <p className="text-[11px] text-[#57534E] mt-0.5">
            Prioridad en carrusel superior de la colección seleccionada.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={destacado}
          onClick={() => setDestacado(!destacado)}
          className={`w-11 h-6 rounded-full p-1 relative transition-colors duration-150 flex-shrink-0 cursor-pointer ${
            destacado ? 'bg-[#1C1917]' : 'bg-[#E7E0D6]'
          }`}
        >
          <span
            className={`w-4 h-4 bg-white rounded-full block shadow-xs transition-transform duration-150 ${
              destacado ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </div>
  </div>
);
