import { useRef, useState, type ChangeEvent } from 'react';
import { getErrorMessage } from '../services/api';
import { normalizeUrlWithHttps } from '../utils/contactHelpers';
import { compressImageFile, sanitizeImageUrl } from '../utils/imageHelpers';

interface ImageUploadFieldProps {
  value: string;
  onChange: (value: string) => void;
  onError: (message: string) => void;
  title: string;
  hint: string;
  previewAlt: string;
  uploadLabel: string;
  replaceLabel?: string;
  removeLabel?: string;
  formatHint?: string;
  urlLabel: string;
  urlPlaceholder: string;
  errorFallback?: string;
  onProcessingChange?: (processing: boolean) => void;
}

export function ImageUploadField({
  value,
  onChange,
  onError,
  title,
  hint,
  previewAlt,
  uploadLabel,
  replaceLabel = 'Trocar foto do dispositivo',
  removeLabel = 'Remover foto',
  formatHint = 'PNG, JPG ou WebP',
  urlLabel,
  urlPlaceholder,
  errorFallback = 'Erro ao processar a imagem.',
  onProcessingChange
}: ImageUploadFieldProps) {
  const [processando, setProcessando] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isUploadedDataUrl = value.startsWith('data:image/');
  const previewUrl = sanitizeImageUrl(
    isUploadedDataUrl ? value : normalizeUrlWithHttps(value)
  );

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessando(true);
    onProcessingChange?.(true);
    onError('');
    try {
      const optimized = await compressImageFile(file);
      onChange(optimized);
    } catch (err) {
      onError(getErrorMessage(err, errorFallback));
    } finally {
      setProcessando(false);
      onProcessingChange?.(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleRemove() {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange('');
  }

  return (
    <div className="image-upload-box">
      <div className="image-upload-header">
        <strong>{title}</strong>
        <span className="field-hint">{hint}</span>
      </div>

      {previewUrl && (
        <div className="image-preview-wrap">
          <img src={previewUrl} alt={previewAlt} className="image-preview" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleRemove}>
            {removeLabel}
          </button>
        </div>
      )}

      <div className="image-upload-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="file-input-hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={processando}
          onClick={() => fileInputRef.current?.click()}
        >
          {processando ? 'Otimizando foto...' : previewUrl ? replaceLabel : uploadLabel}
        </button>
        <span className="field-hint">{formatHint}</span>
      </div>

      <label className="image-url-label">
        {urlLabel}
        <input
          type="text"
          value={isUploadedDataUrl ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isUploadedDataUrl
              ? 'Foto enviada do dispositivo (clique em Remover para usar link)'
              : urlPlaceholder
          }
          disabled={isUploadedDataUrl}
        />
      </label>
    </div>
  );
}
