import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MailSettingsService } from '@/app/core/services/mail-settings.service';
import {
    MailSetting,
    CreateMailSettingRequest,
    UpdateMailSettingRequest,
    MailInboundSettings,
    InboundConnectionTestResult,
} from '@/app/core/models/mail/mail.models';
import { RowActions } from '@app/components/row-actions/row-actions';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { ConfirmModal } from '@app/components/confirm-modal';
import { DEFAULT_IMAP_PORT, deriveImapAddress, describeImapError } from '@/app/utils/mail-inbound';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';
import { InboundMailsModal } from './inbound-mails-modal/inbound-mails-modal';

interface MailSettingForm extends MailInboundSettings {
    userName: string;
    password: string;
    applicationPassword: string;
    smtpAddress: string;
    smtpPort: number;
    isFirst: boolean;
    isBlocked: boolean;
}

const emptyForm = (): MailSettingForm => ({
    userName: '',
    password: '',
    applicationPassword: '',
    smtpAddress: '',
    smtpPort: 587,
    isFirst: false,
    isBlocked: false,
    inboundEnabled: false,
    imapAddress: null,
    imapPort: null,
});

@Component({
    selector: 'app-mail-settings-page',
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal, TranslatePipe, InboundMailsModal],
    templateUrl: './mail-settings.html',
    styleUrl: './mail-settings.scss',
})
export class MailSettingsPage implements OnInit {
    readonly defaultImapPort = DEFAULT_IMAP_PORT;

    settings: MailSetting[] = [];
    loading = false;
    showModal = false;
    editMode = false;
    saving = false;
    selectedSetting: MailSetting | null = null;

    form: MailSettingForm = emptyForm();

    // Gelen yanıtlar: "Bağlantıyı Dene" (formdaki bilgilerle; mail okunmaz, ayar kaydedilmez) ve yanıt listesi
    testingInbound = false;
    inboundTest: InboundConnectionTestResult | null = null;
    showInboundMails = false;

    constructor(private mailService: MailSettingsService) {}

    // Gelen yanıtlar: IMAP sunucusu boş bırakılırsa SMTP adresinden tahmin edilen
    get imapPlaceholder(): string {
        return deriveImapAddress(this.form.smtpAddress) ?? t('imap.ornek.com');
    }

    get imapError(): string | null {
        if (!this.form.inboundEnabled) return null;
        if (!this.form.imapAddress?.trim() && !deriveImapAddress(this.form.smtpAddress)) {
            return t('SMTP adresinden tahmin edilemiyor; IMAP sunucusunu yazın.');
        }
        return describeImapError(this.form.imapAddress, this.form.imapPort);
    }

    get canTestInbound(): boolean {
        return !!this.form.userName?.trim() && !!(this.form.password || this.form.applicationPassword) && !this.imapError;
    }

    get inboundTestSummary(): string {
        const result = this.inboundTest;
        if (!result) return '';
        const params = { host: result.host, port: result.port, count: (result.messageCount ?? 0).toLocaleString(appLocale()) };
        return result.isConnected
            ? t('Bağlantı başarılı: {host}:{port}, gelen kutusunda {count} mail var.', params)
            : t('{host}:{port} sunucusuna bağlanılamadı: {error}', { ...params, error: result.error ?? '' });
    }

    async testInbound(): Promise<void> {
        if (this.testingInbound || !this.canTestInbound) return;
        this.testingInbound = true;
        this.inboundTest = null;
        try {
            const response = await this.mailService.testInbound({
                userName: this.form.userName.trim(),
                password: this.form.password || null,
                applicationPassword: this.form.applicationPassword || null,
                smtpAddress: this.form.smtpAddress?.trim() || null,
                imapAddress: this.form.imapAddress?.trim() || null,
                imapPort: this.form.imapPort ?? null,
            });
            this.inboundTest = response.data ?? null;
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Bağlantı denenemedi.'));
        } finally {
            this.testingInbound = false;
        }
    }

    private inboundFields(): MailInboundSettings {
        return {
            inboundEnabled: this.form.inboundEnabled,
            imapAddress: this.form.imapAddress?.trim() || null,
            imapPort: this.form.imapPort ?? null,
        };
    }

    // Bildirim e-postaları varsayılan (ilk sıradaki) ve aktif ayarla gönderilir; yoksa hiç mail gitmez
    get hasActiveDefault(): boolean {
        return this.settings.some(setting => setting.isFirst && !setting.isBlocked);
    }

    ngOnInit(): void {
        this.loadSettings();
    }

    async loadSettings(): Promise<void> {
        this.loading = true;
        try {
            const response = await this.mailService.getAll();
            this.settings = this.extractArray(response);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Mail ayarları alınamadı.'));
        } finally {
            this.loading = false;
        }
    }

    private extractArray(response: unknown): MailSetting[] {
        if (Array.isArray(response)) return response as MailSetting[];

        if (response && typeof response === 'object') {
            const r = response as { $values?: unknown; data?: unknown; items?: unknown; result?: unknown };
            if (Array.isArray(r.$values)) return r.$values as MailSetting[];
            if (Array.isArray(r.data)) return r.data as MailSetting[];
            if (r.data !== undefined && r.data !== null) return [r.data as MailSetting];
            if (Array.isArray(r.items)) return r.items as MailSetting[];
            if (Array.isArray(r.result)) return r.result as MailSetting[];
            if (r.result !== undefined && r.result !== null) return [r.result as MailSetting];
        }

        return [];
    }

    openCreate(): void {
        this.editMode = false;
        this.selectedSetting = null;
        this.form = emptyForm();
        this.inboundTest = null;
        this.showModal = true;
    }

    openEdit(setting: MailSetting): void {
        this.editMode = true;
        this.selectedSetting = setting;
        this.form = {
            userName: setting.userName,
            password: setting.password,
            applicationPassword: setting.applicationPassword,
            smtpAddress: setting.smtpAddress,
            smtpPort: setting.smtpPort,
            isFirst: setting.isFirst,
            isBlocked: setting.isBlocked,
            inboundEnabled: setting.inboundEnabled ?? false,
            imapAddress: setting.imapAddress ?? null,
            imapPort: setting.imapPort ?? null,
        };
        this.inboundTest = null;
        this.showModal = true;
    }

    async save(): Promise<void> {
        if (this.saving || this.imapError) return;
        this.saving = true;
        try {
            if (this.editMode && this.selectedSetting) {
                const req: UpdateMailSettingRequest = {
                    userName: this.form.userName,
                    password: this.form.password,
                    applicationPassword: this.form.applicationPassword,
                    smtpAddress: this.form.smtpAddress,
                    smtpPort: this.form.smtpPort,
                    isFirst: this.form.isFirst,
                    isBlocked: this.form.isBlocked,
                    ...this.inboundFields(),
                };
                await this.mailService.update(this.selectedSetting.id, req);
            } else {
                const req: CreateMailSettingRequest = {
                    userName: this.form.userName,
                    password: this.form.password,
                    applicationPassword: this.form.applicationPassword,
                    smtpAddress: this.form.smtpAddress,
                    smtpPort: this.form.smtpPort,
                    isFirst: this.form.isFirst,
                    ...this.inboundFields(),
                };
                await this.mailService.create(req);
            }
            this.showModal = false;
            showToast('success', t('Mail ayarı kaydedildi.'));
            await this.loadSettings();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Mail ayarı kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    // Silme onayı sayfa içi modalda sorulur (tarayıcının confirm penceresi yerine)
    pendingDelete: MailSetting | null = null;
    deleting = false;

    deleteSetting(setting: MailSetting): void {
        this.pendingDelete = setting;
    }

    cancelDelete(): void {
        if (!this.deleting) this.pendingDelete = null;
    }

    async confirmDelete(): Promise<void> {
        const setting = this.pendingDelete;
        if (!setting || this.deleting) return;

        this.deleting = true;
        try {
            await this.mailService.delete(setting.id);
            this.pendingDelete = null;
            showToast('success', t('Mail ayarı silindi.'));
            await this.loadSettings();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Mail ayarı silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    closeModal(): void {
        this.showModal = false;
    }
}
