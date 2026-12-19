'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_REQUIREMENTS } from '@/features/driver-onboarding/constants';
import { validateDocumentFile } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import type {
  DriverDocumentKind,
  UploadedDocumentItem,
} from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './DocumentUploader.module.css';

export interface DocumentUploaderProps {
  kind: DriverDocumentKind;
  value: UploadedDocumentItem | null;
  onChange: (item: UploadedDocumentItem | null) => void;
  error?: string;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentUploader({
  kind,
  value,
  onChange,
  error,
  disabled = false,
}: DocumentUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const meta = DOCUMENT_REQUIREMENTS[kind];
  const [localError, setLocalError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState(false);
  const [openingFile, setOpeningFile] = useState(false);

  const handleViewDocument = async () => {
    if (!value?.storageObjectId || openingFile) return;
    setLocalError(null);
    setOpeningFile(true);
    const res = await driverOnboardingService.getDocumentDownloadUrl(
      value.storageObjectId,
    );
    setOpeningFile(false);
    if (!res.ok || !res.data) {
      setLocalError(
        res.error ?? 'Unable to generate secure download link for this document.',
      );
      return;
    }
    if (typeof window !== 'undefined') {
      window.open(res.data.downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateDocumentFile(kind, file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setLocalError(null);
    setUploading(true);
    setProgress(15);

    const res = await driverOnboardingService.uploadDocument(
      kind,
      file,
      (pct) => setProgress(pct),
    );

    setUploading(false);

    if (!res.ok || !res.data) {
      setLocalError(res.error ?? 'Document upload failed. Please try again.');
      return;
    }

    onChange(res.data);
  };

  const handleRemove = () => {
    if (value?.previewUrl) {
      URL.revokeObjectURL(value.previewUrl);
    }
    setLocalError(null);
    setProgress(0);
    onChange(null);
  };

  const displayError = localError ?? error;

  return (
    <div className={styles.wrapper}>
      <div className={cn(styles.card, displayError && styles.cardError)}>
        <div className={styles.headerRow}>
          <div>
            <p className={styles.title}>
              {meta.title}
              {meta.required ? (
                <span className={styles.required} aria-hidden="true">
                  {' '}
                  *
                </span>
              ) : null}
            </p>
            <p className={styles.desc}>{meta.description}</p>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={meta.accept}
          disabled={disabled || uploading}
          onChange={handleFileSelect}
          className="sr-only"
          aria-label={`Upload ${meta.title}`}
        />

        {uploading ? (
          <div className={styles.progressBox} role="status" aria-live="polite">
            <div className={styles.progressLabelRow}>
              <span>Uploading to secure document storage...</span>
              <span>{progress}%</span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : value ? (
          <div className={styles.previewRow}>
            <div className={styles.previewThumb}>
              {value.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={value.previewUrl}
                  alt={`${meta.title} preview`}
                  className={styles.thumbImg}
                />
              ) : (
                <FileText size={20} aria-hidden="true" />
              )}
            </div>

            <div className={styles.fileMeta}>
              <p className={styles.fileName}>{value.fileName}</p>
              <p className={styles.fileSub}>
                {formatFileSize(value.fileSizeBytes)} ·{' '}
                {value.uploadState === 'ERROR' ? (
                  <span className={styles.reattachTag}>
                    {value.errorMessage ?? 'Action required — please upload a new file'}
                  </span>
                ) : value.needsReattach ? (
                  <span className={styles.reattachTag}>
                    Re-attach file required after reload (not stored in localStorage)
                  </span>
                ) : (
                  <span className={styles.readyTag}>
                    <CheckCircle2 size={13} aria-hidden="true" />
                    <span>{value.alreadySubmitted ? 'Submitted on server' : 'Uploaded & verified'}</span>
                  </span>
                )}
              </p>
            </div>

            <div className={styles.fileActions}>
              {value.storageObjectId ? (
                <button
                  type="button"
                  onClick={() => void handleViewDocument()}
                  disabled={openingFile}
                  className={styles.iconBtn}
                  title="View uploaded file via fresh presigned link"
                  aria-label={`View ${meta.title}`}
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  <span>{openingFile ? 'Opening...' : 'View'}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled}
                className={styles.iconBtn}
                title="Replace document"
                aria-label={`Replace ${meta.title}`}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled}
                className={styles.removeBtn}
                title="Remove document"
                aria-label={`Remove ${meta.title}`}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className={styles.dropBtn}
          >
            <Upload size={17} aria-hidden="true" />
            <span>Choose file to upload</span>
          </button>
        )}
      </div>

      {displayError ? (
        <p className={styles.errorRow} role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{displayError}</span>
        </p>
      ) : null}
    </div>
  );
}

