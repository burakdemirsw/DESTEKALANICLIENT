// Müşteri daveti (A6). Davet açma `Auth/send-register-invitation`, kabul `Auth/invitation-preview` +
// `Auth/register-with-invitation`, liste / iptal / yeniden gönderme `RegisterInvitations`.

export type RegisterInvitationStatus = 'pending' | 'used' | 'expired' | 'cancelled';

export interface RegisterInvitation {
    id: string;
    email: string;
    name?: string | null;
    lastName?: string | null;
    invitedByName?: string | null;
    createdDate: string;
    expiredDate: string;
    usedDate?: string | null;
    status: RegisterInvitationStatus;
}

export interface CreateRegisterInvitationRequest {
    name: string;
    lastName: string;
    email: string;
    /** Davet edilen şirket (form alanı değil; sayfanın şirketinden gelir). */
    companyId: string;
}

/** `mailSent` false ise davet açıldı ama e-posta gidemedi. */
export interface RegisterInvitationSendResult {
    invitation: RegisterInvitation;
    mailSent: boolean;
}

export interface RegisterInvitationPreview {
    email: string;
    name?: string | null;
    lastName?: string | null;
    companyName: string;
    firmName: string;
    expiredDate: string;
}

export interface RegisterWithInvitationRequest {
    name: string;
    lastName: string;
    email: string;
    password: string;
    token: string;
}
