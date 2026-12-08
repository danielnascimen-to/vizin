import { useEffect, useState } from 'react';
import { useToast } from '../context/useToast';
import { geocodificarEndereco } from '../utils/geoHelpers';

interface EnderecoPrivacidadeFieldProps {
  resetKey: number | string;
  localizacao: string;
  enderecoCompleto: string;
  exibirEnderecoCompleto: boolean;
  latitude: number | null;
  longitude: number | null;
  onChangeModo: (exibir: boolean) => void;
  onChangeEndereco: (endereco: string) => void;
  onChangeCoords: (lat: number, lng: number) => void;
}

export function EnderecoPrivacidadeField({
  resetKey,
  localizacao,
  enderecoCompleto,
  exibirEnderecoCompleto,
  latitude,
  longitude,
  onChangeModo,
  onChangeEndereco,
  onChangeCoords
}: EnderecoPrivacidadeFieldProps) {
  const toast = useToast();
  const [geocodificando, setGeocodificando] = useState(false);
  const [statusGeoMsg, setStatusGeoMsg] = useState('');

  useEffect(() => {
    setStatusGeoMsg('');
  }, [resetKey]);

  async function handleGeocodificar() {
    setGeocodificando(true);
    setStatusGeoMsg('');
    try {
      const res = await geocodificarEndereco(enderecoCompleto, localizacao);
      if (res) {
        onChangeCoords(res.lat, res.lng);
        setStatusGeoMsg(
          `Pino exato encontrado no mapa (${res.lat.toFixed(4)}, ${res.lng.toFixed(4)}).`
        );
        toast.success('Endereço localizado no mapa!');
      } else {
        setStatusGeoMsg(
          'Não foi possível encontrar o número exato; o mapa usará o centro do bairro informado.'
        );
        toast.warning('Endereço não encontrado exatamente; usaremos o centro do bairro.');
      }
    } finally {
      setGeocodificando(false);
    }
  }

  return (
    <div className="address-visibility-box">
      <strong>Exibição no Mural e no Mapa</strong>
      <span className="field-hint">
        Escolha se os clientes verão apenas o bairro (mais privacidade) ou seu endereço completo com pino exato no mapa.
      </span>
      <div className="mode-switch address-mode-switch">
        <button
          type="button"
          className={!exibirEnderecoCompleto ? 'active' : ''}
          onClick={() => {
            onChangeModo(false);
            setStatusGeoMsg('');
          }}
        >
          Apenas bairro
        </button>
        <button
          type="button"
          className={exibirEnderecoCompleto ? 'active' : ''}
          onClick={() => onChangeModo(true)}
        >
          Endereço completo
        </button>
      </div>

      {exibirEnderecoCompleto && (
        <div className="form-stack" style={{ marginTop: '0.65rem' }}>
          <label>
            Endereço completo (rua, número, complemento)
            <input
              type="text"
              required
              maxLength={220}
              value={enderecoCompleto}
              onChange={(e) => {
                onChangeEndereco(e.target.value);
                setStatusGeoMsg('');
              }}
              placeholder="Ex: Rua Moreira César, 250 - Loja 4"
            />
          </label>
          <div className="address-geo-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={geocodificando || !enderecoCompleto.trim()}
              onClick={handleGeocodificar}
            >
              {geocodificando ? 'Buscando no mapa...' : 'Localizar endereço no mapa'}
            </button>
            {latitude !== null && longitude !== null && (
              <span className="badge badge-approved">Pino exato pronto</span>
            )}
          </div>
          {statusGeoMsg && <span className="field-hint">{statusGeoMsg}</span>}
        </div>
      )}
    </div>
  );
}
