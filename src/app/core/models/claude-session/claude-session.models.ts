// Claude oturumları (API: ClaudeSessions). Claude yöneticinin bilgisayarındaki köprüde (tools/claude-worker) çalışır;
// olay türleri köprüdeki engine.js ve API'deki ClaudeEventKinds ile birlikte değişir.

export interface ClaudeOption {
    id: string;
    name: string;
}

// online false: yöneticinin bilgisayarı kapalı ya da köprü çalışmıyor
export interface ClaudeWorkerInfoResponse {
    online: boolean;
    defaultModel?: string | null;
    models: ClaudeOption[];
    projects: ClaudeOption[];
}

export type ClaudeSessionStatus = 'idle' | 'running' | 'waiting';
export type ClaudeSessionMode = 'plan' | 'manual' | 'auto';

export interface ClaudeSessionResponse {
    id: string;
    userRequestId?: string | null;
    requestNo?: string | null;
    title: string;
    projectKey: string;
    model: string;
    effort?: string | null;
    mode: ClaudeSessionMode;
    status: ClaudeSessionStatus;
    totalTokens: number;
    totalDurationMs: number;
    createdDate: string;
    updatedDate: string;
    // Doluysa oturum kapatılmıştır: mesaj yazılamaz, "Yeniden Aç" ile sürer
    closedDate?: string | null;
}

export interface CreateClaudeSessionRequest {
    userRequestId?: string | null;
    title?: string | null;
    projectKey: string;
    model: string;
    effort?: string | null;
    // Claude'a giden ilk mesaj (talebin metni)
    text: string;
}

// Yalnız gönderilen alanlar değişir
export interface ClaudeSettingsRequest {
    model?: string;
    effort?: string;
    mode?: ClaudeSessionMode;
}

export type ClaudePermissionBehavior = 'allow' | 'deny';

// ── Eşleştirmeler: hangi uygulamanın / şirketin talebi Claude'a gönderilebilir ──

// projectKey boşsa uygulama Claude'a bağlı değildir
export interface ClaudeApplicationSetting {
    applicationId: string;
    name: string;
    projectKey?: string | null;
}

export interface ClaudeCompanySetting {
    companyId: string;
    name: string;
    enabled: boolean;
}

export interface ClaudeSettingsResponse {
    applications: ClaudeApplicationSetting[];
    companies: ClaudeCompanySetting[];
}

// Listeler tümüyle yazılır: gönderilmeyen eşleştirme silinir
export interface SaveClaudeSettingsRequest {
    applications: { applicationId: string; projectKey: string }[];
    companyIds: string[];
}

// Talep Claude'a gönderilebilir mi; enabled ise projectKey talebin inceleneceği projedir
export interface ClaudeAvailabilityResponse {
    enabled: boolean;
    projectKey?: string | null;
    reason?: string | null;
}

// ── Olaylar ──

export interface ClaudeTextBlock {
    type: 'text';
    text: string;
}

export interface ClaudeToolUseBlock {
    type: 'tool_use';
    id: string;
    name: string;
    input?: Record<string, unknown> | null;
}

export interface ClaudeRateWindow {
    utilization: number;
    resetsAt: number;
}

// Olayın içeriği türüne göre değişir; kullanılan alanlar aşağıdadır
export interface ClaudeEventPayload {
    text?: string;
    blocks?: (ClaudeTextBlock | ClaudeToolUseBlock)[];
    sub?: boolean;
    toolUseId?: string;
    isError?: boolean;
    requestId?: string;
    toolName?: string;
    input?: Record<string, unknown> | null;
    // expired: Claude süreci kapandığı / köprü yeniden başladığı için istek geçersiz oldu
    behavior?: ClaudePermissionBehavior | 'expired';
    durationMs?: number;
    tokens?: number;
    status?: ClaudeSessionStatus;
    totalTokens?: number;
    totalDurationMs?: number;
    // Durum olayında: oturum kapatıldıysa tarihi, açıksa null
    closedDate?: string | null;
    info?: { status?: string; unifiedWindows?: { five_hour?: ClaudeRateWindow } } | null;
}

export type ClaudeEventKind =
    | 'user' | 'assistant' | 'tool_result' | 'permission' | 'permission_answer' | 'result' | 'info' | 'error'
    | 'delta' | 'rate' | 'status';

// seq 0: olay yalnız canlı iletilmiştir (kaydedilmez)
export interface ClaudeSessionEventResponse {
    sessionId: string;
    seq: number;
    kind: ClaudeEventKind;
    payload: ClaudeEventPayload;
    createdDate: string;
}
