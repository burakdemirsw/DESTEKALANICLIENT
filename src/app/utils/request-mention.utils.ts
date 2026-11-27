import { UserRequestMentionCandidate } from '@/app/core/models/user-request/user-request-mention.models';

// Talep mesajındaki @anmalar. Anma adı, adı + soyadının harf / rakam dışı atılmış, Türkçe harfleri sadeleşmiş küçük
// hâlidir ("Kadir Can" → "kadircan"); kural API'deki Application.Helpers.MentionHandle ile aynıdır (iki kural birlikte
// güncellenir). Kimin anıldığına ve kime bildirim gideceğine sunucu karar verir; burası öneri listesi ve vurgu içindir.
// Eski iPhone Safari geriye bakışlı (lookbehind) düzenli ifadeyi tanımadığı için "@" öncesi karakter gruba alınır.

// "@" öncesinde harf / rakam olmamalı ("ad@site.com" anma sayılmaz)
const MENTION_PATTERN = /(^|[^\p{L}\p{M}\p{N}_])@([\p{L}\p{M}\p{N}]+)/gu;
const MENTION_AT_CARET = /(^|[^\p{L}\p{M}\p{N}_])@([\p{L}\p{M}\p{N}]*)$/u;
const MAX_SUGGESTIONS = 8;

// Yazılmakta olan anma: "@" ile imleç arası
export interface MentionQuery {
    start: number;
    end: number;
    query: string;
}

export interface MessagePart {
    text: string;
    mention: boolean;
}

export function normalizeMentionHandle(value: string | null | undefined): string {
    return (value ?? '')
        .normalize('NFD')
        .replace(/ı/g, 'i')
        .replace(/[^\p{L}\p{N}]/gu, '')
        .toLowerCase();
}

// İmlecin hemen solunda "@yazı" varsa onu döner (öneri listesi açılır); yoksa null.
export function findMentionQuery(text: string, caret: number): MentionQuery | null {
    const match = MENTION_AT_CARET.exec(text.slice(0, caret));
    if (!match) return null;
    return { start: match.index + match[1].length, end: caret, query: match[2] };
}

// Önce anma adı yazılanla başlayanlar, sonra ad / soyaddan biri ("@can" → Kadir Can), sonra adın içinde geçenler.
export function filterMentionCandidates(candidates: UserRequestMentionCandidate[], query: string): UserRequestMentionCandidate[] {
    const normalized = normalizeMentionHandle(query);
    if (!normalized) return candidates.slice(0, MAX_SUGGESTIONS);

    const rank = (candidate: UserRequestMentionCandidate): number => {
        if (candidate.handle.startsWith(normalized)) return 0;
        if (candidate.fullName.split(/\s+/).some(word => normalizeMentionHandle(word).startsWith(normalized))) return 1;
        return candidate.handle.includes(normalized) ? 2 : -1;
    };

    return candidates
        .map(candidate => ({ candidate, score: rank(candidate) }))
        .filter(item => item.score >= 0)
        .sort((left, right) => left.score - right.score)
        .slice(0, MAX_SUGGESTIONS)
        .map(item => item.candidate);
}

// Yazılan "@yazı"yı "@anmaadi " ile değiştirir; imleç eklenen adın arkasına gelir.
export function insertMention(text: string, query: MentionQuery, handle: string): { text: string; caret: number } {
    const after = text.slice(query.end);
    const hasSpaceAfter = /^\s/.test(after);
    const insertion = `@${handle}${hasSpaceAfter ? '' : ' '}`;
    const caret = query.start + insertion.length + (hasSpaceAfter ? 1 : 0);
    return { text: text.slice(0, query.start) + insertion + after, caret };
}

// Mesaj metnini düz metin ve anma parçalarına ayırır; yalnız talepte anılabilecek bir kişinin adı vurgulanır.
export function splitMentions(text: string, handles: ReadonlySet<string>): MessagePart[] {
    if (!handles.size || !text.includes('@')) return [{ text, mention: false }];

    const parts: MessagePart[] = [];
    let last = 0;
    for (const match of text.matchAll(MENTION_PATTERN)) {
        if (!handles.has(normalizeMentionHandle(match[2]))) continue;

        const start = (match.index ?? 0) + match[1].length;
        const end = start + 1 + match[2].length;
        if (start > last) parts.push({ text: text.slice(last, start), mention: false });
        parts.push({ text: text.slice(start, end), mention: true });
        last = end;
    }
    if (last < text.length) parts.push({ text: text.slice(last), mention: false });
    return parts;
}
