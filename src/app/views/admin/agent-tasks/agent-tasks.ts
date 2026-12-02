import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SupportAgentService } from '@core/services/support-agent.service';
import { SupportAgentAccountResponse, SupportAgentTaskResponse } from '@core/models/support-agent/support-agent.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { formatDateTime } from '@/app/utils/support-request.utils';
import {
    AGENT_BODY_MAX_LENGTH,
    AGENT_MAX_RECIPIENTS,
    AGENT_NAME_MAX_LENGTH,
    AGENT_SUBJECT_MAX_LENGTH,
    AGENT_TASK_DEFINITIONS,
    AgentTaskDefinition,
    parseAgentRecipients,
} from '@/app/utils/support-agent-task';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface AgentTaskForm {
    definition: AgentTaskDefinition;
    isEnabled: boolean;
    waitValue: number | null;
    runHour: number;
    subject: string;
    body: string;
    recipients: string;
    lastRunDate: string | null;
    saving: boolean;
}

/**
 * Otomatik Görevler: Agent hesabının ("Destek Asistanı") zamanlı görevleri. Her görev kendi kartında ayrı kaydedilir;
 * görevleri API'nin arka plan işi yapar, bu ekran yalnız ayarı yazar. Kural API'dedir (SupportAgentTaskPolicy), ekran
 * tanımları utils/support-agent-task.ts'te. Yalnız yönetici (yetkiyi API verir).
 */
@Component({
    selector: 'app-agent-tasks-page',
    imports: [FormsModule, RouterModule, TranslatePipe],
    templateUrl: './agent-tasks.html',
    styleUrl: './agent-tasks.scss',
})
export class AgentTasksPage implements OnInit {
    readonly subjectMaxLength = AGENT_SUBJECT_MAX_LENGTH;
    readonly bodyMaxLength = AGENT_BODY_MAX_LENGTH;
    readonly nameMaxLength = AGENT_NAME_MAX_LENGTH;
    readonly hours = Array.from({ length: 24 }, (_, hour) => hour);

    loading = true;
    loadError = '';
    agentName = '';
    // false: Agent hesabı veritabanında yok; talebe mesaj yazan görev çalışmaz
    agentReady = true;
    tasks: AgentTaskForm[] = [];

    // Asistan hesabı: firmanın kendi şirketinin kullanıcısı; adı / soyadı buradan değişir (eski API'de null)
    agent: SupportAgentAccountResponse | null = null;
    accountForm = { name: '', lastName: '' };
    accountSaving = false;

    constructor(private supportAgentService: SupportAgentService) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const data = (await this.supportAgentService.getTasks())?.data;
            this.agentName = data?.agentName ?? '';
            this.agentReady = data?.agentReady ?? false;
            this.setAgent(data?.agent ?? null);
            const stored = data?.tasks ?? [];
            // API'nin tanımadığı görev gösterilmez (eski API)
            this.tasks = AGENT_TASK_DEFINITIONS
                .map(definition => ({ definition, task: stored.find(task => task.key === definition.key) }))
                .filter((item): item is { definition: AgentTaskDefinition; task: SupportAgentTaskResponse } => !!item.task)
                .map(item => this.toForm(item.definition, item.task));
        } catch (err) {
            this.tasks = [];
            this.loadError = describeHttpError(err) || t('Otomatik görevler yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    // ── Asistan hesabı ──
    // Eski API hesap bilgisini döndürmez: kart yalnız hesap bilgisi geldiyse ya da hesap yoksa (oluşturmak için) çıkar
    get showAccountCard(): boolean {
        return !!this.agent || !this.agentReady;
    }

    accountError(): string {
        const name = this.accountForm.name.trim();
        const lastName = this.accountForm.lastName.trim();
        if (!name || !lastName) return t('Ad ve soyad zorunludur.');
        return '';
    }

    get accountChanged(): boolean {
        return !this.agent
            || this.accountForm.name.trim() !== this.agent.name
            || this.accountForm.lastName.trim() !== this.agent.lastName;
    }

    canSaveAccount(): boolean {
        return !this.accountSaving && !this.accountError() && this.accountChanged;
    }

    async saveAccount(): Promise<void> {
        if (!this.canSaveAccount()) return;
        const creating = !this.agent;
        this.accountSaving = true;
        try {
            const saved = (await this.supportAgentService.saveAccount({
                name: this.accountForm.name.trim(),
                lastName: this.accountForm.lastName.trim(),
            }))?.data;
            if (saved) {
                this.setAgent(saved);
                this.agentReady = true;
                this.agentName = `${saved.name} ${saved.lastName}`.trim();
            }
            showToast('success', creating ? t('Asistan hesabı oluşturuldu.') : t('Asistan hesabı kaydedildi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Asistan hesabı kaydedilemedi.'));
        } finally {
            this.accountSaving = false;
        }
    }

    private setAgent(agent: SupportAgentAccountResponse | null): void {
        this.agent = agent;
        // Hesap yoksa oluşturulacak hesabın önerilen adı
        this.accountForm = agent
            ? { name: agent.name, lastName: agent.lastName }
            : { name: t('Destek'), lastName: t('Asistanı') };
    }

    hourLabel(hour: number): string {
        return `${String(hour).padStart(2, '0')}:00`;
    }

    formatDate(value: string | null): string {
        return formatDateTime(value);
    }

    // ── Doğrulama (kural API'de de uygulanır) ──
    waitError(task: AgentTaskForm): string {
        const wait = task.definition.wait;
        if (!wait) return '';
        const value = task.waitValue;
        if (value === null || !Number.isInteger(value) || value < wait.min || value > wait.max) {
            return t('{min} ile {max} arasında bir sayı girin.', { min: wait.min, max: wait.max });
        }
        return '';
    }

    recipientsError(task: AgentTaskForm): string {
        if (!task.definition.hasSchedule) return '';
        const { addresses, invalid } = parseAgentRecipients(task.recipients);
        if (invalid) return t('Geçersiz e-posta adresi: {address}', { address: invalid });
        if (addresses.length > AGENT_MAX_RECIPIENTS) return t('En çok {max} adres yazılabilir.', { max: AGENT_MAX_RECIPIENTS });
        if (task.isEnabled && !addresses.length) return t('Görevi açmak için en az bir e-posta adresi yazın.');
        return '';
    }

    canSave(task: AgentTaskForm): boolean {
        return !task.saving && !this.waitError(task) && !this.recipientsError(task);
    }

    async save(task: AgentTaskForm): Promise<void> {
        if (!this.canSave(task)) return;

        const definition = task.definition;
        task.saving = true;
        try {
            const response = await this.supportAgentService.saveTask(definition.key, {
                isEnabled: definition.canDisable ? task.isEnabled : true,
                waitValue: definition.wait ? task.waitValue : null,
                runHour: definition.hasSchedule ? task.runHour : null,
                subject: definition.hasSubject ? task.subject.trim() || null : null,
                body: task.body.trim() || null,
                recipients: definition.hasSchedule ? parseAgentRecipients(task.recipients).addresses.join(', ') || null : null,
            });
            const saved = response?.data;
            // Boş bırakılan konu / metin varsayılana döner; ekranda kaydedilen hâli gösterilir
            if (saved) Object.assign(task, this.toForm(definition, saved));
            showToast('success', t('{title}: kaydedildi.', { title: t(definition.title) }));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Görev kaydedilemedi.'));
        } finally {
            task.saving = false;
        }
    }

    private toForm(definition: AgentTaskDefinition, task: SupportAgentTaskResponse): AgentTaskForm {
        return {
            definition,
            isEnabled: task.isEnabled,
            waitValue: task.waitValue,
            runHour: task.runHour ?? 9,
            subject: task.subject ?? '',
            body: task.body ?? '',
            recipients: task.recipients ?? '',
            lastRunDate: task.lastRunDate,
            saving: false,
        };
    }
}
