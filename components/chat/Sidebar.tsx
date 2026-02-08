'use client';

import { Plus, MessageSquare } from 'lucide-react';

type Conversation = {
  id: string;
  title?: string | null;
  created?: string | null;
  messages?: any[];
  [key: string]: any;
};

type SidebarProps = {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (conversation: Conversation) => void;
  onNewLocal: () => void;
  onRename: (conversation: Conversation) => void;
  onDelete: (conversation: Conversation) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
};

export const Sidebar = ({
  conversations,
  activeId,
  onSelect,
  onNewLocal,
  onRename,
  onDelete,
  collapsed,
  onToggleCollapsed,
}: SidebarProps) => {
  return (
    <div className="w-[280px] bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Заголовок с иконкой и названием */}
      <div className="px-6 py-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center">
            
          </div>
          <h1 className="text-xl font-semibold text-gray-900">AI-ассистент</h1>
        </div>
      </div>

      {/* Кнопка "Новый чат" */}
      <div className="px-4 py-4">
        <button
          onClick={onNewLocal}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          type="button"
        >
          <Plus className="w-5 h-5 text-gray-700" />
          <span className="text-sm font-medium text-gray-700">Новый чат</span>
        </button>
      </div>

      {/* История чатов */}
      <div className="flex-1 overflow-auto px-4">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-gray-900 px-2">История чатов</h2>
        </div>
        <ul className="space-y-1">
          {conversations.map((conversation) => (
            <li
              key={conversation.id}
              className={`px-3 py-2 cursor-pointer rounded-lg transition-colors ${
                conversation.id === activeId
                  ? 'bg-gray-100'
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => onSelect(conversation)}
            >
              <div className="text-sm font-medium text-gray-900 truncate">
                {conversation.title || 'Чат'}
              </div>
            </li>
          ))}
          {conversations.length === 0 && (
            <li className="px-3 py-4 text-sm text-gray-500 text-center">
              Нет сохранённых чатов
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};
