import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MailSettingsService } from '@/app/core/services/mail-settings.service';
import {
    MailSetting,
    CreateMailSettingRequest,
    UpdateMailSettingRequest,
    MailInboundSettings,
} from '@/app/core/models/mail/mail.models';
import { RowActions } from '@app/components/row-actions/row-actions';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { ConfirmModal } from '@app/components/confirm-modal';
import { DEFAULT_IMAP_PORT, deriveImapAddress, describeImapError } from '@/app/utils/mail-inbound';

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
    imports: [CommonModule, FormsModule, RowActions, ConfirmModal],
    templateUrl: './mail-settings.html',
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

    constructor(private mailService: MailSettingsService) {}

    // Gelen yanıtlar: IMAP sunucusu boş bırakılırsa SMTP adresinden tahmin edilen
    get imapPlaceholder(): string {
        return deriveImapAddress(this.form.smtpAddress) ?? 'imap.ornek.com';
    }

    get imapError(): string | null {
        if (!this.form.inboundEnabled) return null;
        if (!this.form.imapAddress?.trim() && !deriveImapAddress(this.form.smtpAddress)) {
            return 'SMTP adresinden tahmin edilemiyor; IMAP sunucusunu yazın.';
        }
        return describeImapError(this.form.imapAddress, this.form.imapPort);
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
            //console.log('MailSettings response:', response);
            this.settings = this.extractArray(response);
        } catch (err) {
            console.error('MailSettings error:', err);
        } finally {
            this.loading = false;
        }
    }

    private extractArray(response: any): any[] {
        if (Array.isArray(response)) return response;
        if (response?.$values) return response.$values;
        if (response?.data) return Array.isArray(response.data) ? response.data : [response.data];
        if (response?.items) return response.items;
        if (response?.result) return Array.isArray(response.result) ? response.result : [response.result];
        return [];
    }

    openCreate(): void {
        this.editMode = false;
        this.selectedSetting = null;
        this.form = emptyForm();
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
            showToast('success', 'Mail ayarı kaydedildi.');
            await this.loadSettings();
        } catch (err) {
            showToast('error', describeHttpError(err) || 'Mail ayarı kaydedilemedi.');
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
            showToast('success', 'Mail ayarı silindi.');
            await this.loadSettings();
        } catch (err) {
            console.error('Delete error:', err);
            showToast('error', describeHttpError(err) || 'Mail ayarı silinemedi.');
        } finally {
            this.deleting = false;
        }
    }

    closeModal(): void {
        this.showModal = false;
    }
}
