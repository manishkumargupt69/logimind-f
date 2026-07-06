import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { SkeletonModule } from 'primeng/skeleton';
import { AvatarModule } from 'primeng/avatar';
import { BadgeModule } from 'primeng/badge';
import { TranslateDirective } from '@/core/i18n/translate.directive';
import { TranslationService } from '@/core/i18n/translation.service';
import { AiService } from '../ai.service';
import { Subject, takeUntil } from 'rxjs';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isLoading?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

@Component({
  selector: 'app-chat-bot',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    TooltipModule,
    SkeletonModule,
    AvatarModule,
    BadgeModule,
    TranslateDirective
  ],
  templateUrl: './chat-bot.component.html',
  styleUrl: './chat-bot.component.scss'
})
export class ChatBotComponent implements OnInit, OnDestroy {
  private readonly aiService = inject(AiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly translationService = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('messageTextarea') messageTextarea!: ElementRef<HTMLTextAreaElement>;

  conversations: Conversation[] = [];
  activeConversation: Conversation | null = null;
  showHistory = false;
  userInput = '';
  isLoading = false;

  private readonly storageKey = 'tms_chat_conversations';

  get activeMessages(): ChatMessage[] {
    return this.activeConversation?.messages ?? [];
  }

  get hasMessages(): boolean {
    return (this.activeConversation?.messages ?? []).length > 0;
  }

  ngOnInit(): void {
    this.loadConversations();
    if (this.conversations.length === 0) {
      this.newConversation();
    } else {
      this.activeConversation = this.conversations[0];
      this.cdr.markForCheck();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadConversations(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as any[];
        this.conversations = parsed.map((c) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
          messages: (c.messages as any[]).map((m) => ({
            ...m,
            timestamp: new Date(m.timestamp)
          }))
        }));
      }
    } catch {
      this.conversations = [];
    }
  }

  saveConversations(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.conversations));
    } catch {
      // Ignore storage errors
    }
  }

  newConversation(): void {
    const conv: Conversation = {
      id: this.generateId(),
      title: this.translationService.translate('label.newConversation', 'New Conversation'),
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.conversations.unshift(conv);
    this.activeConversation = conv;
    this.saveConversations();
    this.cdr.markForCheck();
  }

  selectConversation(conv: Conversation): void {
    this.activeConversation = conv;
    this.cdr.markForCheck();
    setTimeout(() => this.scrollToBottom(), 100);
  }

  deleteConversation(conv: Conversation, event: Event): void {
    event.stopPropagation();
    const idx = this.conversations.findIndex((c) => c.id === conv.id);
    if (idx !== -1) {
      this.conversations.splice(idx, 1);
    }
    if (this.activeConversation?.id === conv.id) {
      if (this.conversations.length > 0) {
        this.activeConversation = this.conversations[0];
      } else {
        this.newConversation();
        return;
      }
    }
    this.saveConversations();
    this.cdr.markForCheck();
  }

  toggleHistory(): void {
    this.showHistory = !this.showHistory;
    this.cdr.markForCheck();
  }

  onEnterKey(event: Event): void {
    const ke = event as KeyboardEvent;
    if (!ke.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  sendMessage(): void {
    const content = this.userInput.trim();
    if (!content || this.isLoading) {
      return;
    }

    if (!this.activeConversation) {
      this.newConversation();
    }

    const userMsg: ChatMessage = {
      id: this.generateId(),
      role: 'user',
      content,
      timestamp: new Date()
    };

    this.activeConversation!.messages.push(userMsg);

    if (this.activeConversation!.messages.filter((m) => m.role === 'user').length === 1) {
      this.activeConversation!.title = content.substring(0, 45) + (content.length > 45 ? '…' : '');
    }

    const loadingId = this.generateId();
    const loadingMsg: ChatMessage = {
      id: loadingId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isLoading: true
    };
    this.activeConversation!.messages.push(loadingMsg);

    this.userInput = '';
    this.isLoading = true;
    this.cdr.markForCheck();
    setTimeout(() => this.scrollToBottom(), 50);
    this.resetTextareaHeight();

    const apiMessages = this.activeConversation!.messages
      .filter((m) => !m.isLoading)
      .map((m) => ({ role: m.role, content: m.content }));

    this.aiService.chatWithAI(apiMessages)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const assistantContent: string =
            response?.choices?.[0]?.message?.content ??
            this.translationService.translate('common.aiErrorResponse', 'Sorry, I could not process that request.');

          const msgIdx = this.activeConversation!.messages.findIndex((m) => m.id === loadingId);
          if (msgIdx !== -1) {
            this.activeConversation!.messages[msgIdx] = {
              id: loadingId,
              role: 'assistant',
              content: assistantContent,
              timestamp: new Date(),
              isLoading: false
            };
          }
          this.activeConversation!.updatedAt = new Date();
          this.isLoading = false;
          this.saveConversations();
          this.cdr.markForCheck();
          setTimeout(() => this.scrollToBottom(), 50);
        },
        error: () => {
          const msgIdx = this.activeConversation!.messages.findIndex((m) => m.id === loadingId);
          if (msgIdx !== -1) {
            this.activeConversation!.messages[msgIdx] = {
              id: loadingId,
              role: 'assistant',
              content: this.translationService.translate('common.aiErrorResponse', 'Sorry, an error occurred. Please try again.'),
              timestamp: new Date(),
              isLoading: false
            };
          }
          this.isLoading = false;
          this.cdr.markForCheck();
        }
      });
  }

  parseMarkdown(text: string): SafeHtml {
    if (!text) {
      return this.sanitizer.bypassSecurityTrustHtml('');
    }

    let html = text;

    // Markdown tables
    html = this.parseMarkdownTables(html);

    // Fenced code blocks
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_match, lang, code) => {
      const language = lang ? lang.toLowerCase() : 'text';
      return `<div class="cb-code-wrapper"><div class="cb-code-header"><span class="cb-code-lang">${this.escapeHtml(language)}</span><button class="cb-copy-btn" onclick="navigator.clipboard.writeText(this.closest('.cb-code-wrapper').querySelector('code').innerText)">Copy</button></div><pre class="cb-code-pre"><code class="cb-code">${this.escapeHtml(code.trim())}</code></pre></div>`;
    });

    // Inline code
    html = html.replace(/`([^`\n]+)`/g, '<code class="cb-inline-code">$1</code>');

    // Bold + italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Italic
    html = html.replace(/(?<!\*)\*(?!\*)([^*\n]+)\*(?!\*)/g, '<em>$1</em>');

    // Blockquote
    html = html.replace(/^&gt; (.+)$/gm, '<blockquote class="cb-blockquote">$1</blockquote>');
    html = html.replace(/^> (.+)$/gm, '<blockquote class="cb-blockquote">$1</blockquote>');

    // Headers
    html = html.replace(/^### (.+)$/gm, '<h3 class="cb-h3">$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2 class="cb-h2">$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1 class="cb-h1">$1</h1>');

    // Horizontal rule
    html = html.replace(/^---$/gm, '<hr class="cb-hr">');

    // Unordered list items
    html = html.replace(/^[\*\-\+] (.+)$/gm, '<li class="cb-li">$1</li>');
    html = html.replace(/(<li class="cb-li">[\s\S]*?<\/li>)(?!\s*<li)/g, '<ul class="cb-ul">$1</ul>');

    // Ordered list items
    html = html.replace(/^\d+\. (.+)$/gm, '<li class="cb-ol-li">$1</li>');
    html = html.replace(/(<li class="cb-ol-li">[\s\S]*?<\/li>)(?!\s*<li)/g, '<ol class="cb-ol">$1</ol>');

    // Links
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="cb-link">$1</a>');

    // Images
    html = html.replace(/!\[([^\]]*)\]\((https?:\/\/[^\)]+)\)/g, '<div class="cb-img-wrapper"><img src="$2" alt="$1" class="cb-img" loading="lazy"><span class="cb-img-caption">$1</span></div>');

    // Double newlines to paragraphs
    const parts = html.split(/\n{2,}/);
    html = parts.map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      if (trimmed.match(/^<(h[1-6]|ul|ol|pre|div|blockquote|hr|table)/)) return trimmed;
      return `<p class="cb-p">${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).filter(Boolean).join('\n');

    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  private parseMarkdownTables(text: string): string {
    const tableRegex = /(\|.+\|\r?\n\|[-: |]+\|\r?\n(?:\|.+\|\r?\n?)+)/g;
    return text.replace(tableRegex, (match) => {
      const rows = match.trim().split(/\r?\n/);
      const headers = rows[0].split('|').map((c) => c.trim()).filter(Boolean);
      const bodyRows = rows.slice(2);

      let tableHtml = '<div class="cb-table-wrapper"><table class="cb-table"><thead><tr>';
      headers.forEach((h) => {
        tableHtml += `<th>${this.escapeHtml(h)}</th>`;
      });
      tableHtml += '</tr></thead><tbody>';

      bodyRows.forEach((row) => {
        const cells = row.split('|').map((c) => c.trim()).filter(Boolean);
        if (cells.length > 0) {
          tableHtml += '<tr>';
          cells.forEach((cell) => {
            tableHtml += `<td>${this.escapeHtml(cell)}</td>`;
          });
          tableHtml += '</tr>';
        }
      });

      tableHtml += '</tbody></table></div>';
      return tableHtml;
    });
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  scrollToBottom(): void {
    const el = this.messagesContainer?.nativeElement;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }

  onTextareaInput(event: Event): void {
    const el = event.target as HTMLTextAreaElement;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }

  private resetTextareaHeight(): void {
    const el = this.messageTextarea?.nativeElement;
    if (el) {
      el.style.height = 'auto';
    }
  }

  formatRelativeDate(date: Date): string {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 86400000);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (d.getTime() === today.getTime()) {
      return this.translationService.translate('common.today', 'Today');
    }
    if (d.getTime() === yesterday.getTime()) {
      return this.translationService.translate('common.yesterday', 'Yesterday');
    }
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getConversationGroups(): Array<{ label: string; items: Conversation[] }> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 86400000);
    const lastWeek = new Date(today.getTime() - 7 * 86400000);

    const groups: Record<string, Conversation[]> = {
      today: [],
      yesterday: [],
      lastWeek: [],
      older: []
    };

    this.conversations.forEach((c) => {
      const d = new Date(c.updatedAt.getFullYear(), c.updatedAt.getMonth(), c.updatedAt.getDate());
      if (d.getTime() >= today.getTime()) {
        groups['today'].push(c);
      } else if (d.getTime() >= yesterday.getTime()) {
        groups['yesterday'].push(c);
      } else if (d.getTime() >= lastWeek.getTime()) {
        groups['lastWeek'].push(c);
      } else {
        groups['older'].push(c);
      }
    });

    const result: Array<{ label: string; items: Conversation[] }> = [];
    if (groups['today'].length) result.push({ label: this.translationService.translate('common.today', 'Today'), items: groups['today'] });
    if (groups['yesterday'].length) result.push({ label: this.translationService.translate('common.yesterday', 'Yesterday'), items: groups['yesterday'] });
    if (groups['lastWeek'].length) result.push({ label: this.translationService.translate('common.lastWeek', 'Last 7 days'), items: groups['lastWeek'] });
    if (groups['older'].length) result.push({ label: this.translationService.translate('common.older', 'Older'), items: groups['older'] });
    return result;
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }

  trackByConv(_idx: number, conv: Conversation): string {
    return conv.id;
  }

  trackByMsg(_idx: number, msg: ChatMessage): string {
    return msg.id;
  }

  trackByGroup(_idx: number, group: { label: string }): string {
    return group.label;
  }
}
