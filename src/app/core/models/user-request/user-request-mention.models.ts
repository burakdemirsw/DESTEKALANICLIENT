// GET UserRequests/{requestId}/mention-candidates: talep detayında @ ile anılabilecek kişi. Talebi görebilenler
// listelenir (destek yöneticileri ve talebin şirketinin kullanıcıları); e-posta adresi dönmez.
export interface UserRequestMentionCandidate {
    userId: string;
    // Mesajda yazılan ad: "kadircan" → "@kadircan"
    handle: string;
    fullName: string;
    isManager: boolean;
}
