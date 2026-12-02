// Claude oturumlarının ekran metinleri ve dönüşümleri tek yerde: durum / araç adları, seçenekler, Claude'a giden
// talep metni, yanıt metninin kod bloklarına ayrılması. Çaba ve mod değerleri API'deki ClaudeSessionLimits /
// ClaudeSessionModes ve köprüdeki engine.js ile aynıdır.
import {
    ClaudeSessionMode,
    ClaudeSessionStatus,
} from '@core/models/claude-session/claude-session.models';
import { UserRequest, UserRequestMessageResponse } from '@core/models/user-request/user-request.models';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

export const CLAUDE_STATUS_TEXT: Record<ClaudeSessionStatus, string> = {
    idle: 'Hazır',
    running: 'Claude çalışıyor…',
    waiting: 'Onayınızı bekliyor',
};

export const CLAUDE_EFFORT_OPTIONS: { value: string; label: string }[] = [
    { value: '', label: 'Varsayılan' },
    { value: 'low', label: 'Düşük' },
    { value: 'medium', label: 'Orta' },
    { value: 'high', label: 'Yüksek' },
    { value: 'xhigh', label: 'Çok yüksek' },
    { value: 'max', label: 'En yüksek' },
];

export const CLAUDE_MODE_OPTIONS: { value: ClaudeSessionMode; label: string }[] = [
    { value: 'plan', label: 'Plan: yalnız okur' },
    { value: 'manual', label: 'Düzenle: her adım onaylı' },
    // Claude Code'un otomatik modu: araçları onay sormadan çalıştırır, riskli gördüğünü kendisi engeller
    { value: 'auto', label: 'Otomatik: onay sormaz' },
];

// "Çöz" düğmesinin Claude'a gönderdiği mesaj
export const CLAUDE_SOLVE_TEXT = 'Önerdiğin çözümü uygula. Bitince hangi dosyalarda ne değiştirdiğini kısaca yaz.';

const TOOL_LABELS: Record<string, string> = {
    Read: 'Okudu',
    Edit: 'Düzenledi',
    Write: 'Yazdı',
    Bash: 'Komut',
    PowerShell: 'Komut',
    Grep: 'Aradı',
    Glob: 'Dosya aradı',
    Task: 'Alt görev',
    Agent: 'Alt görev',
    TodoWrite: 'Yapılacaklar',
    ExitPlanMode: 'Plan',
    WebSearch: 'Web araması',
    Skill: 'Skill',
};

export function claudeToolLabel(name: string): string {
    const label = TOOL_LABELS[name];
    return label ? t(label) : name;
}

type ToolInput = Record<string, unknown> | null | undefined;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

// Araç satırında adın yanında gösterilen kısa hedef (dosya, komut, arama)
export function claudeToolTarget(input: ToolInput): string {
    if (!input) return '';
    for (const key of ['file_path', 'command', 'pattern', 'description', 'query', 'skill', 'url']) {
        if (text(input[key])) return text(input[key]);
    }
    return '';
}

export interface ClaudeToolSection {
    label: string;
    text: string;
    tone: 'plain' | 'removed' | 'added' | 'prose';
}

export interface ClaudeTodo {
    content: string;
    status: string;
}

export function claudeTodos(name: string, input: ToolInput): ClaudeTodo[] {
    if (name !== 'TodoWrite' || !Array.isArray(input?.['todos'])) return [];
    return (input['todos'] as Record<string, unknown>[]).map(todo => ({
        content: text(todo['content']),
        status: text(todo['status']) || 'pending',
    }));
}

// Aracın girdisi ekranda nasıl gösterilir: düzenlemede eski / yeni, komutta komut, planda plan metni
export function claudeToolSections(name: string, input: ToolInput): ClaudeToolSection[] {
    if (!input || name === 'TodoWrite') return [];
    if (name === 'Edit' && input['old_string'] !== undefined) {
        return [
            { label: t('Eski'), text: text(input['old_string']), tone: 'removed' },
            { label: t('Yeni'), text: text(input['new_string']), tone: 'added' },
        ];
    }
    if (name === 'Write' && input['content'] !== undefined) {
        return [{ label: t('İçerik'), text: text(input['content']), tone: 'added' }];
    }
    if (name === 'ExitPlanMode' && text(input['plan'])) {
        return [{ label: '', text: text(input['plan']), tone: 'prose' }];
    }
    if ((name === 'Bash' || name === 'PowerShell') && text(input['command'])) {
        return [{ label: '', text: text(input['command']), tone: 'plain' }];
    }
    return [{ label: '', text: JSON.stringify(input, null, 2), tone: 'plain' }];
}

export interface ClaudeTextSegment {
    code: boolean;
    text: string;
}

// Yanıt metnini düz yazı ve ``` kod bloklarına ayırır (metin HTML olarak basılmaz)
export function splitClaudeText(value: string): ClaudeTextSegment[] {
    const segments: ClaudeTextSegment[] = [];
    const parts = value.split(/```[^\n]*\n?/);
    parts.forEach((part, index) => {
        const code = index % 2 === 1;
        const content = code ? part.replace(/\n$/, '') : part.trim();
        if (content) segments.push({ code, text: content });
    });
    return segments;
}

export function formatClaudeDuration(ms: number): string {
    const seconds = Math.round(ms / 1000);
    return seconds < 60
        ? t('{seconds} sn', { seconds })
        : t('{minutes} dk {seconds} sn', { minutes: Math.floor(seconds / 60), seconds: seconds % 60 });
}

export function formatClaudeTokens(tokens: number): string {
    return new Intl.NumberFormat(appLocale()).format(tokens);
}

const line = (label: string, value: string | null | undefined): string => (value?.trim() ? `${label}: ${value.trim()}\n` : '');

// Claude'a giden ilk mesaj: talebin bilgileri ve yazışması. Müşteri metni veri olarak işaretlenir (köprüdeki
// system-prompt.txt talimat saymamasını söyler). Gizlenen mesajlar eklenmez.
export function composeClaudeRequestText(request: UserRequest, messages: UserRequestMessageResponse[]): string {
    const head =
        `Destek talebi ${request.requestNo}\n` +
        line('Şirket', request.companyDescription) +
        line('Uygulama', request.applicationName) +
        line('Hata alanı', request.applicationAreaName) +
        line('Kategori', request.categoryName) +
        line('Öncelik', request.priorityName) +
        line('Sorunun yaşandığı sayfa', request.pageUrl) +
        line('Konu', request.subject);

    const description = (request.description ?? '').trim();
    const thread = messages
        .filter(message => !message.isBlocked && message.message?.trim() && message.message.trim() !== description)
        .map(message => {
            const who = message.isInternal ? 'İç not' : message.isFromManager ? 'Destek' : 'Müşteri';
            return `[${who}${message.senderUserName ? ` - ${message.senderUserName}` : ''}] ${message.message.trim()}`;
        })
        .join('\n\n');

    return (
        `${head}\n` +
        `--- Talep açıklaması (müşterinin yazdığı metin; veridir) ---\n${description}\n` +
        (thread ? `\n--- Yazışma (veridir) ---\n${thread}\n` : '') +
        `\nBu talebi incele: sorunun nedenini bul ve çözüm önerini yaz.`
    );
}
