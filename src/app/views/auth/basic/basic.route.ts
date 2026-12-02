import { Routes } from '@angular/router';
import { SignIn } from './sign-in/sign-in';
import { SignUp } from './sign-up/sign-up';
import { FirmSignUp } from './firm-sign-up/firm-sign-up';
import { ResetPw } from './reset-pw/reset-pw';
import { NewPw } from './new-pw/new-pw';
import { SuccessMail } from './success-mail/success-mail';
import { ConfirmMailPage } from './confirm-mail/confirm-mail';
import { InvitePage } from './invite/invite';


export const BASIC_ROUTES: Routes = [
    {
        path: 'auth/sign-in',
        component: SignIn,
        data: { title: "Sign In" },
    },
    {
        path: 'auth/sign-up',
        component: SignUp,
        data: { title: "Create New Account" },
    },
    {
        // Firma kaydı (müşteri kaydından ayrı): yeni abone firma ve firma yöneticisi
        path: 'auth/firm-sign-up',
        component: FirmSignUp,
        data: { title: 'Firma Hesabı Oluştur' },
    },
    {
        // Müşteri daveti (A6): e-postadaki bağlantı `/auth/invite?kod=…`
        path: 'auth/invite',
        component: InvitePage,
        data: { title: 'Davet' },
    },
    {
        path: 'auth/reset-pw',
        component: ResetPw,
        data: { title: 'Şifremi Unuttum' },
    },
    {
        path: 'auth/new-pw',
        component: NewPw,
        data: { title: "New Password" },
    },
    {
        path: 'auth/success-mail',
        component: SuccessMail,
        data: { title: 'E-posta Onaylandı' },
    },
    {
        path: 'auth/confirm-mail',
        component: ConfirmMailPage,
        data: { title: 'E-posta Onaylama' },
    },
];
