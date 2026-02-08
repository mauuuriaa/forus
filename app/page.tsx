'use client';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { DocumentPanel } from '@/components/document/DocumentPanel';
import type { DocumentState, ProcessDiagramState } from '@/lib/document/types';
import { applyDocumentPatches, type DocumentPatch } from '@/lib/documentPatches';
import { PromptsManager } from './api/promts/PromtsManager';
import { Header } from '@/components/chat/Header';
import { Sidebar } from '@/components/chat/Sidebar';
import { ConversationArea } from '@/components/chat/ConversationArea';
import { PromptInputWrapper } from '@/components/chat/PromptInputWrapper';
import { Loader } from '@/components/ai-elements/loader';

export default function ChatPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [conversationsLoaded, setConversationsLoaded] = useState(false);
  const [promptsLoaded, setPromptsLoaded] = useState(false);
  const bootCompletedRef = useRef(false);

  const [input, setInput] = useState('');
  const [authUser, setAuthUser] = useState<{ id: string; username: string } | null>(null);
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const toggleAuthMode = () => setAuthMode((prev) => (prev === 'login' ? 'register' : 'login'));
  const [initialMessages] = useState<any[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [document, setDocument] = useState<DocumentState>({
    title: '',
    content: '',
    isStreaming: false,
  });
  const [viewDocument, setViewDocument] = useState<DocumentState>({
    title: '',
    content: '',
    isStreaming: false,
  });
  const [diagramState, setDiagramState] = useState<ProcessDiagramState | null>(null);
  const [diagramSteps, setDiagramSteps] = useState<any[]>([]);
  const [isDiagramLoading, setIsDiagramLoading] = useState(false);
  const [loadedDiagramConversationId, setLoadedDiagramConversationId] = useState<string | null>(null);
  const lastDiagramUserMessageIdRef = useRef<string | null>(null);
  const [isChatsPanelVisible, setIsChatsPanelVisible] = useState(true);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);

  const handlePromptSelect = useCallback((content: string, prompt: any) => {
    setSelectedPromptId(prompt?.id ?? null);
  }, []);

  const handlePromptsReady = useCallback(() => {
    setPromptsLoaded(true);
  }, []);

  const handleRegenerate = (messageId: string) => {
    const index = messages.findIndex(m => m.id === messageId);
    if (index === -1) return;
    
    const message = messages[index];
    let newMessages;
    
    if (message.role === 'user') {
      newMessages = messages.slice(0, index + 1);
    } else {
      newMessages = messages.slice(0, index);
    }
    
    setMessages(newMessages);
    regenerate({ body: { messages: newMessages } });
  };

  const handleEdit = (messageId: string, newContent: string) => {
    const index = messages.findIndex(m => m.id === messageId);
    if (index === -1) return;
    
    const updatedMessage = {
      ...messages[index],
      parts: [{ type: 'text' as const, text: newContent }],
    };
    
    const newMessages = [...messages.slice(0, index), updatedMessage];
    
    setMessages(newMessages as any);
    regenerate({ body: { messages: newMessages } });
  };

  const [conversationsList, setConversationsList] = useState<any[]>([]);
  const conversationsListRef = useRef<any[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [viewConversationId, setViewConversationId] = useState<string | null>(null);

  const setConversationIdAndView = useCallback<React.Dispatch<React.SetStateAction<string | null>>>(
    (next) => {
      setConversationId((prev) => {
        const resolved = typeof next === 'function' ? (next as any)(prev) : next;
        setViewConversationId(resolved);
        return resolved;
      });
    },
    []
  );

  const viewedConversation = useMemo(() => {
    if (!viewConversationId) return null;
    return (conversationsList || []).find((c: any) => c?.id === viewConversationId) || null;
  }, [conversationsList, viewConversationId]);

  useEffect(() => {
    conversationsListRef.current = conversationsList || [];
  }, [conversationsList]);

  const updateEngineDocument = useCallback(
    (updater: (prev: DocumentState) => DocumentState) => {
      setDocument(updater);
      if (viewConversationId === conversationId) {
        setViewDocument(updater);
      }
    },
    [conversationId, viewConversationId]
  );

  function toUIMessages(raw: any[]): any[] {
    if (!Array.isArray(raw)) return [];
    return raw.map(m => ({
      id: m.id,
      role: m.role === 'assistant' ? 'assistant' : 'user',
      parts: Array.isArray(m.parts) && m.parts.length > 0
        ? m.parts
        : [{ type: 'text', text: m.text || '' }],
      metadata: m.metadata || {},
    }));
  }

  function getLastAssistantId(uiMessages: any[]): string | null {
    if (!Array.isArray(uiMessages)) return null;
    for (let i = uiMessages.length - 1; i >= 0; i--) {
      const m = uiMessages[i];
      if (m?.role === 'assistant' && m?.id) return String(m.id);
    }
    return null;
  }

  function extractTitleFromMarkdown(markdown?: string | null): string | null {
    const text = String(markdown || '').replace(/\r\n?/g, '\n');
    if (!text.trim()) return null;
    const lines = text.split('\n');
    for (const line of lines) {
      const t = line.trim();
      if (!t) continue;
      const m = t.match(/^#\s+(.+?)\s*$/);
      if (m?.[1]) return m[1].trim();
      break;
    }
    return null;
  }

  function normalizeConversationTitle(conv: any): any {
    const existing = String(conv?.title ?? '').trim();
    const fallback = extractTitleFromMarkdown(conv?.document_content);

    const isGeneric = !existing || existing.toLowerCase() === 'чат' || existing.toLowerCase() === 'chat';
    const nextTitle = isGeneric && fallback ? fallback : existing;
    return { ...conv, title: nextTitle || conv?.title };
  }

  const transport = useMemo(() => {
    const base = '/api/chat';
    const params: string[] = [];
    if (authUser?.id) params.push(`userId=${encodeURIComponent(authUser.id)}`);
    if (conversationId) params.push(`conversationId=${encodeURIComponent(conversationId)}`);
    const api = params.length ? `${base}?${params.join('&')}` : base;
    return new DefaultChatTransport({ api });
  }, [authUser?.id, conversationId]);

  const lastErrorSignatureRef = useRef<string>('');

  function collectErrorText(err: any): string {
    if (!err) return '';
    if (typeof err === 'string') return err;
    const chunks: string[] = [];
    const push = (v: any) => {
      const s = typeof v === 'string' ? v : v ? String(v) : '';
      if (s && !chunks.includes(s)) chunks.push(s);
    };

    push(err.message);
    push(err.name);
    push((err as any).responseBody);
    push((err as any).statusCode);
    if ((err as any).response) {
      push((err as any).response.statusText);
      push((err as any).response.status);
    }
    return chunks.join(' | ');
  }

  const {
    messages,
    setMessages,
    status,
    error,
    sendMessage,
    regenerate,
    stop,
    attachedFiles,
  } = useChat({
    transport,
    initialMessages,
    onError: (err) => {
      const sig = collectErrorText(err);
      if (sig && sig !== lastErrorSignatureRef.current) {
        lastErrorSignatureRef.current = sig;
        console.error('[Chat Error]', err);
        alert(`Ошибка: ${sig}`);
      }
    },
    onChunk: ({ chunk }) => {
      if ((chunk as any)?.type === 'document-patch') {
        const p = (chunk as any).patch as DocumentPatch;
        updateEngineDocument((prev) => applyDocumentPatches(prev, [p]));
      }
    },
  });

  const [lastSavedAssistantId, setLastSavedAssistantId] = useState<string | null>(null);

  const displayMessages = useMemo(() => {
    if (viewConversationId !== conversationId) {
      return toUIMessages(viewedConversation?.messages || []);
    }
    return messages;
  }, [viewConversationId, conversationId, messages, viewedConversation]);

  const displayStatus = useMemo(() => {
    if (viewConversationId !== conversationId) return 'ready';
    return status;
  }, [viewConversationId, conversationId, status]);

  const [chatKey, setChatKey] = useState<string>('');

  useEffect(() => {
    setChatKey(`chat-${viewConversationId || 'none'}`);
  }, [viewConversationId]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const r = await fetch('/api/auth');
        const j = await r.json();
        if (j.authenticated && j.user) {
          setAuthUser({ id: j.user.id, username: j.user.username });
        }
      } catch (e) {
        console.warn('Auth check failed', e);
      }
      setAuthChecked(true);
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (!authUser?.id || conversationsLoaded) return;

    const load = async () => {
      try {
        const resp = await fetch(`/api/conversations?userId=${encodeURIComponent(authUser.id)}`);
        const data = await resp.json();
        const raw = data.conversations || [];
        const list = raw.map(normalizeConversationTitle);
        setConversationsList(list);
      } catch (e) {
        console.error('Failed to load conversations', e);
      }
      setConversationsLoaded(true);
    };
    load();
  }, [authUser, conversationsLoaded]);

  const isBooting = !authChecked || (authUser && !conversationsLoaded) || (authUser && !promptsLoaded);

  useEffect(() => {
    if (isBooting || bootCompletedRef.current) return;
    bootCompletedRef.current = true;

    const savedId = localStorage.getItem('activeConversationId');
    if (savedId && conversationsList.length > 0) {
      const found = conversationsList.find((c: any) => c?.id === savedId);
      if (found) {
        handleSelectConversation(found);
        return;
      }
    }

    if (!viewConversationId && conversationsList.length > 0) {
      handleSelectConversation(conversationsList[0]);
    }
  }, [isBooting, conversationsList]);

  const handleAuth = async () => {
    if (!authUsername.trim() || !authPassword.trim()) {
      alert('Please enter both username and password');
      return;
    }

    try {
      const body = { username: authUsername, password: authPassword };
      const resp = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, mode: authMode }),
      });

      const json = await resp.json();
      if (!resp.ok) {
        alert(json.error || 'Authentication failed');
        return;
      }

      if (json.success && json.user) {
        setAuthUser({ id: json.user.id, username: json.user.username });
        setAuthUsername('');
        setAuthPassword('');
      }
    } catch (e) {
      console.error('Auth error', e);
      alert('Authentication error');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
      setAuthUser(null);
      setConversationsList([]);
      setViewConversationId(null);
      setConversationId(null);
      setMessages([]);
      setDocument({ title: '', content: '', isStreaming: false });
      setViewDocument({ title: '', content: '', isStreaming: false });
      localStorage.removeItem('activeConversationId');
      setConversationsLoaded(false);
    } catch (e) {
      console.error('Logout error', e);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRenameConversation = async (conversation: any) => {
    const newTitle = prompt('Новый заголовок:', conversation.title || '');
    if (!newTitle) return;

    const updated = { ...conversation, title: newTitle };
    setConversationsList((prev) => prev.map((c) => (c.id === conversation.id ? updated : c)));

    if (String(conversation.id).startsWith('local-')) return;

    try {
      const messagesToSave = conversation.id === conversationId ? messages : toUIMessages(conversation.messages || []);
      await fetch('/api/conversations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: conversation.id, title: newTitle, messages: messagesToSave }),
      });
    } catch (e) {
      console.error('Failed to rename', e);
    }
  };

  const handleDeleteConversation = async (conversation: any) => {
    if (!confirm(`Удалить "${conversation.title || 'чат'}"?`)) return;

    setConversationsList((prev) => prev.filter((c) => c.id !== conversation.id));

    if (viewConversationId === conversation.id) {
      setViewConversationId(null);
      if (conversationId === conversation.id) {
        setConversationId(null);
        setMessages([]);
        setDocument({ title: '', content: '', isStreaming: false });
      }
      setViewDocument({ title: '', content: '', isStreaming: false });
    }

    if (String(conversation.id).startsWith('local-')) {
      localStorage.removeItem('activeConversationId');
      return;
    }

    try {
      await fetch('/api/conversations', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: conversation.id }),
      });
      localStorage.removeItem('activeConversationId');
    } catch (e) {
      console.error('Failed to delete', e);
    }
  };

  const prepareSend = useCallback(async () => {
    if (!viewConversationId) return null;

    if (viewConversationId !== conversationId && status !== 'ready') {
      return null;
    }

    if (viewConversationId !== conversationId) {
      setConversationId(viewConversationId);
      const hydrated = toUIMessages(viewedConversation?.messages || []);
      setMessages(hydrated);

      if (viewedConversation?.document_content) {
        const derived = extractTitleFromMarkdown(viewedConversation.document_content);
        const nextDoc = {
          title: (viewedConversation.title && String(viewedConversation.title).trim().toLowerCase() !== 'чат')
            ? viewedConversation.title
            : (derived || 'Документ'),
          content: viewedConversation.document_content,
          isStreaming: false,
        } as DocumentState;
        setDocument(nextDoc);
      } else {
        setDocument({ title: '', content: '', isStreaming: false });
      }
    }

    return viewConversationId;
  }, [viewConversationId, conversationId, status, viewedConversation, setConversationId, setMessages]);

  const handleUserMessageQueued = useCallback((message: any) => {
    setMessages((prev) => [...prev, message]);
  }, [setMessages]);

  useEffect(() => {
    const lastAssistantId = getLastAssistantId(messages);
    if (
      conversationId &&
      !String(conversationId).startsWith('local-') &&
      authUser?.id &&
      lastAssistantId &&
      lastAssistantId !== lastSavedAssistantId &&
      status === 'ready'
    ) {
      setLastSavedAssistantId(lastAssistantId);

      fetch('/api/conversations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, messages, documentContent: document.content }),
      }).catch((err) => console.warn('Failed to auto-save conversation on new assistant message', err));
    }
  }, [conversationId, authUser?.id, messages, lastSavedAssistantId, status, document.content]);

  const handleDocumentEdit = async (updated: DocumentState) => {
    setViewDocument(updated);
    if (viewConversationId === conversationId) {
      setDocument(updated);
    }

    if (viewConversationId) {
      setConversationsList((prev) =>
        prev.map((c) =>
          c.id === viewConversationId ? { ...c, document_content: updated.content } : c
        )
      );
    }

    if (viewConversationId && !String(viewConversationId).startsWith('local-')) {
      try {
        const messagesForPut = viewConversationId === conversationId
          ? messages
          : toUIMessages(viewedConversation?.messages || []);
        await fetch('/api/conversations', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: viewConversationId, messages: messagesForPut, documentContent: updated.content }),
        });
      } catch (e) {
        console.warn('Failed to persist document edit', e);
      }
    }
  };

  const handleNewLocalConversation = () => {
    if (!authUser?.id) return;
    const localId = `local-${Date.now()}`;
    const localConv = {
      id: localId,
      title: `Новый чат ${new Date().toLocaleTimeString()}`,
      created: new Date().toISOString(),
      messages: [],
      local: true,
    } as any;
    setConversationsList((prev) => [localConv, ...prev]);
    setViewConversationId(localId);
    if (status === 'ready') {
      setConversationId(localId);
      setMessages([]);
      setDocument({ title: '', content: '', isStreaming: false });
    }
    setViewDocument({ title: '', content: '', isStreaming: false });
    localStorage.setItem('activeConversationId', localId);
  };

  const handleSelectConversation = (conversation: any) => {
    if (!conversation?.id) return;

    if (conversationId && !String(conversationId).startsWith('local-') && authUser?.id && messages.length > 0) {
      fetch('/api/conversations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, messages, documentContent: document.content }),
      }).catch(err => console.warn('Failed to save conversation on switch', err));
    }

    setViewConversationId(conversation.id);
    localStorage.setItem('activeConversationId', conversation.id);

    if (conversation.document_content) {
      const derived = extractTitleFromMarkdown(conversation.document_content);
      setViewDocument({
        title: (conversation.title && String(conversation.title).trim().toLowerCase() !== 'чат')
          ? conversation.title
          : (derived || 'Документ'),
        content: conversation.document_content,
        isStreaming: false,
      });
    } else {
      setViewDocument({ title: '', content: '', isStreaming: false });
    }

    if (status !== 'ready' && conversationId && conversation.id !== conversationId) {
      return;
    }

    setConversationId(conversation.id);
    const hydrated = toUIMessages(conversation.messages);
    setLastSavedAssistantId(getLastAssistantId(hydrated));
    setMessages(hydrated);

    if (conversation.document_content) {
      const derived = extractTitleFromMarkdown(conversation.document_content);
      const nextDoc = {
        title: (conversation.title && String(conversation.title).trim().toLowerCase() !== 'чат')
          ? conversation.title
          : (derived || 'Документ'),
        content: conversation.document_content,
        isStreaming: false,
      } as DocumentState;
      setDocument(nextDoc);
      setViewDocument(nextDoc);
    } else {
      const emptyDoc = { title: '', content: '', isStreaming: false } as DocumentState;
      setDocument(emptyDoc);
      setViewDocument(emptyDoc);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">

      {isBooting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <Loader size={18} />
            <span>Загрузка…</span>
          </div>
        </div>
      )}

      <Header
        authUser={authUser}
        authUsername={authUsername}
        authPassword={authPassword}
        authMode={authMode}
        onAuth={handleAuth}
        onLogout={handleLogout}
        setAuthUsername={setAuthUsername}
        setAuthPassword={setAuthPassword}
        toggleAuthMode={toggleAuthMode}
      />

      {/* Основная область */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          conversations={conversationsList}
          activeId={viewConversationId}
          onSelect={handleSelectConversation}
          onNewLocal={handleNewLocalConversation}
          onRename={handleRenameConversation}
          onDelete={handleDeleteConversation}
          collapsed={!isChatsPanelVisible}
          onToggleCollapsed={() => setIsChatsPanelVisible((v) => !v)}
        />
        
        {/* Центральная часть — чат */}
        <div className="flex flex-col flex-1 bg-white">
          <ConversationArea
            chatKey={chatKey}
            messages={displayMessages}
            status={displayStatus}
            copiedId={copiedId}
            onRegenerate={(id) => {
              if (viewConversationId !== conversationId) return;
              handleRegenerate(id);
            }}
            onCopy={handleCopy}
            onEdit={(id, content) => {
              if (viewConversationId !== conversationId) return;
              handleEdit(id, content);
            }}
          />
          
          {/* Поле ввода и менеджер промптов */}
          <div className="border-t border-gray-200 p-6 bg-white">
            <div className="max-w-3xl mx-auto space-y-3">
              <PromptInputWrapper
                className="w-full"
                input={input}
                setInput={setInput}
                status={status}
                authUser={authUser}
                conversationId={conversationId}
                setConversationId={setConversationIdAndView}
                setConversationsList={setConversationsList}
                setMessages={setMessages}
                sendMessage={sendMessage}
                stop={stop}
                selectedPromptId={selectedPromptId}
                documentContent={document.content}
                prepareSend={prepareSend}
                onUserMessageQueued={handleUserMessageQueued}
              />
              
            </div>
          </div>
        </div>
        
        {/* Правая часть — документ */}
        <DocumentPanel 
          document={viewDocument} 
          onEdit={handleDocumentEdit} 
          attachments={attachedFiles} 
          diagramState={diagramState} 
          diagramSteps={diagramSteps} 
          isLoading={isDiagramLoading} 
        />
      </div>
    </div>
  );
}
