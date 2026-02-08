'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FileText,
  FileSpreadsheet,
  FileImage,
  FileVideo,
  FileAudio,
  Presentation,
  Image as ImageIcon,
  Download,
  Plus,
} from 'lucide-react';
import remarkBreaks from 'remark-breaks';

import { Response } from '@/components/ai-elements/response';
import { Button } from '@/components/ui/button';
import type { Attachment, DocumentState, ProcessDiagramState } from '@/lib/document/types';
import { extractTitleFromMarkdown, formatDocumentContent } from '@/lib/document/formatting';

type DocumentPanelProps = {
  document: DocumentState;
  onCopy?: (payload: { title: string; content: string }) => void;
  onEdit?: (payload: DocumentState) => void;
  attachments?: Attachment[];
  diagramState?: ProcessDiagramState | null;
  diagramSteps?: any[];
  isLoading?: boolean;
};

function getFileIcon(att: Attachment) {
  const name = att?.name || '';
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const mt = String(att?.mediaType || '').toLowerCase();

  if (mt.includes('pdf') || ext === 'pdf') return <FileText className="w-5 h-5 text-red-500" />;
  if (mt.includes('word') || ['doc', 'docx'].includes(ext)) return <FileText className="w-5 h-5 text-blue-600" />;
  if (mt.includes('spreadsheet') || ['xls', 'xlsx'].includes(ext)) return <FileSpreadsheet className="w-5 h-5 text-green-600" />;
  if (mt.includes('presentation') || ['ppt', 'pptx'].includes(ext)) return <Presentation className="w-5 h-5 text-orange-500" />;
  if (mt.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif'].includes(ext)) return <FileImage className="w-5 h-5 text-purple-500" />;
  if (mt.startsWith('video/') || ['mp4', 'mov', 'avi'].includes(ext)) return <FileVideo className="w-5 h-5 text-pink-500" />;
  if (mt.startsWith('audio/') || ['mp3', 'wav', 'aac'].includes(ext)) return <FileAudio className="w-5 h-5 text-indigo-500" />;

  return <FileText className="w-5 h-5 text-gray-500" />;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export const DocumentPanel = ({ 
  document, 
  onCopy, 
  onEdit, 
  attachments,
  diagramState,
  diagramSteps,
  isLoading 
}: DocumentPanelProps) => {
  const [draftTitle, setDraftTitle] = useState(document.title);
  const [draftContent, setDraftContent] = useState(document.content);
  const [localDoc, setLocalDoc] = useState<DocumentState>(document);

  // Синхронизация с внешним состоянием
  useEffect(() => {
    setLocalDoc(document);
    setDraftTitle(document.title);
    setDraftContent(document.content);
  }, [document]);

  // Автосохранение при изменении
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setDraftTitle(newTitle);
    
    // Дебаунс для автосохранения
    if (onEdit) {
      onEdit({ ...localDoc, title: newTitle });
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setDraftContent(newContent);
    
    // Дебаунс для автосохранения
    if (onEdit) {
      onEdit({ ...localDoc, content: newContent });
    }
  };

  const isEmpty = !localDoc.isStreaming && !localDoc.title && !localDoc.content.trim().length;

  const displayTitle = (() => {
    const raw = String(localDoc.title || '').trim();
    if (localDoc.isStreaming) {
      return raw || 'Генерация документа…';
    }

    const generic =
      !raw ||
      raw.toLowerCase() === 'чат' ||
      raw.toLowerCase() === 'документ' ||
      raw.toLowerCase() === 'пример документа';
    const fromContent = extractTitleFromMarkdown(localDoc.content);
    return generic && fromContent ? fromContent : raw || 'Пример документа';
  })();

  const handleDownloadAttachment = async (att: Attachment) => {
    if (!att?.url) return;
    try {
      const a = document.createElement('a');
      a.href = att.url;
      a.download = att.name || 'attachment';
      a.click();
    } catch (e) {
      console.error('Failed to download attachment', e);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Правая панель - Редактирование документа */}
      <div className="flex-1 flex flex-col">
        {/* Заголовок правой панели с кнопками */}
        

        {/* Область редактирования */}
        <div className="flex-1 overflow-auto px-6 py-6">
          <div className="space-y-6">
            {/* Поле заголовка */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Заголовок документа
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={handleTitleChange}
                placeholder="Введите заголовок..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Поле содержимого */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Содержимое (Markdown)
              </label>
              <textarea
                value={draftContent}
                onChange={handleContentChange}
                placeholder="Введите содержимое документа в формате Markdown..."
                className="w-full h-[400px] px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-none"
              />
            </div>

            {/* Превью документа */}
            {draftContent && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Предпросмотр
                </label>
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                  <Response className="prose prose-sm max-w-none" remarkPlugins={[remarkBreaks]}>
                    {formatDocumentContent(draftContent)}
                  </Response>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Кнопка добавления файла */}
        <div className="border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            className="w-full flex items-center justify-center gap-2 px-4 py-5 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <FileText className="w-5 h-5 text-gray-700" />
            <span className="text-sm font-medium text-gray-700">Добавить файл</span>
          </button>
        </div>

        {/* Список загруженных файлов */}
        {Array.isArray(attachments) && attachments.length > 0 && (
          <div className="border-t border-gray-200 px-6 py-4">
            <div className="space-y-2">
              {attachments.map((att, idx) => {
                const name = att?.name || 'attachment';
                const ext = name.split('.').pop()?.toUpperCase() || '';

                return (
                  <div
                    key={att?.id || `${name}-${idx}`}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => handleDownloadAttachment(att)}
                  >
                    {getFileIcon(att)}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {ext} {formatFileSize((att as any)?.size)}
                      </div>
                    </div>
                    <Download className="w-4 h-4 text-gray-500" />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
