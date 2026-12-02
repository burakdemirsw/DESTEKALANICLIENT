import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { UserRequestsService } from '@core/services/user-requests.service';
import { RequestResponsiblesService } from '@core/services/request-responsibles.service';
import { UpdateUserRequestRequest, UserRequest } from '@core/models/user-request/user-request.models';
import { RequestApplicationResponse } from '@core/models/request-application/request-application.models';
import { RequestCategoryResponse } from '@core/models/request-category/request-category.models';
import { RequestPriorityResponse } from '@core/models/request-priority/request-priority.models';
import { RequestStatusResponse } from '@core/models/request-status/request-status.models';
import { RequestResponsibleUser } from '@core/models/request-responsible/request-responsible.models';
import { RequestApplicationAreaResponse } from '@core/models/request-application-area/request-application-area.models';
import { fullName } from '@/app/utils/support-request.utils';
import { areasForApplication, isAreaOfApplication } from '@/app/utils/request-application-area';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** Modalın ihtiyaç duyduğu talep alanları; liste satırı (UserRequest / UserRequestResponse) doğrudan verilebilir. */
export type EditableUserRequest = Pick<
    UserRequest,
    | 'id' | 'requestNo' | 'subject' | 'description' | 'applicationId' | 'categoryId' | 'statusId' | 'priorityId' | 'isBlocked'
    | 'assignedUserId' | 'assignedUserName' | 'assignedUserLastName' | 'applicationAreaId'
>;

interface RequestEditForm {
    subject: string;
    description: string;
    applicationId: string;
    applicationAreaId: string;
    categoryId: string;
    priorityId: string;
    statusId: string;
    assignedUserId: string;
    isBlocked: boolean;
}

type RequiredField = 'subject' | 'categoryId' | 'priorityId' | 'statusId';

/**
 * Talebi düzenler (konu, açıklama, uygulama, kategori, öncelik, durum, atanan kişi, aktiflik) ve kaydeder.
 * Yalnız yöneticinin talep listesinde (Destek Taleplerim) açılır; yetkiyi API verir.
 */
@Component({
    selector: 'app-request-edit-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './request-edit-modal.html',
    styleUrl: './request-edit-modal.scss',
})
export class RequestEditModal implements OnInit, AfterViewInit {
    @Input({ required: true }) request!: EditableUserRequest;
    @Input() applications: RequestApplicationResponse[] = [];
    /** Uygulamaların hata alanları; verilmezse alan seçimi gösterilmez (talepteki alan korunur). */
    @Input() areas: RequestApplicationAreaResponse[] = [];
    @Input() categories: RequestCategoryResponse[] = [];
    @Input() priorities: RequestPriorityResponse[] = [];
    @Input() statuses: RequestStatusResponse[] = [];
    /** Atanabilecek destek yöneticileri; verilmezse modal kendisi yükler. */
    @Input() managers: RequestResponsibleUser[] | null = null;

    @Output() saved = new EventEmitter<void>();
    @Output() cancelled = new EventEmitter<void>();

    @ViewChild('subjectInput') private subjectInput?: ElementRef<HTMLInputElement>;

    form: RequestEditForm = {
        subject: '',
        description: '',
        applicationId: '',
        applicationAreaId: '',
        categoryId: '',
        priorityId: '',
        statusId: '',
        assignedUserId: '',
        isBlocked: false,
    };
    assignees: RequestResponsibleUser[] = [];
    assigneesLoading = false;
    saving = false;
    saveAttempted = false;

    constructor(
        private requestService: UserRequestsService,
        private responsiblesService: RequestResponsiblesService,
    ) {}

    async ngOnInit(): Promise<void> {
        const request = this.request;
        this.form = {
            subject: request.subject ?? '',
            description: request.description ?? '',
            applicationId: request.applicationId ?? '',
            applicationAreaId: request.applicationAreaId ?? '',
            categoryId: request.categoryId ?? '',
            priorityId: request.priorityId ?? '',
            statusId: request.statusId ?? '',
            assignedUserId: request.assignedUserId ?? '',
            isBlocked: request.isBlocked ?? false,
        };

        if (this.managers) {
            this.assignees = this.managers;
            return;
        }

        this.assigneesLoading = true;
        try {
            const response = await this.responsiblesService.getCandidates();
            this.assignees = response?.data ?? [];
        } catch {
            this.assignees = [];
        } finally {
            this.assigneesLoading = false;
        }
    }

    ngAfterViewInit(): void {
        setTimeout(() => this.subjectInput?.nativeElement.focus());
    }

    // Pasif kayıtlar listelenmez; talepte seçili olan pasif olsa da görünür.
    get activeApplications(): RequestApplicationResponse[] {
        return this.applications.filter(a => !a.isBlocked || a.id === this.form.applicationId);
    }

    // Uygulamaya bağlı kategori yalnız o uygulamada, bağı olmayan kategori her uygulamada seçilir.
    get activeCategories(): RequestCategoryResponse[] {
        return this.categories.filter(c => c.id === this.form.categoryId || (!c.isBlocked && this.isCategoryAllowed(c)));
    }

    // Seçili uygulamanın hata alanları (talepte seçili olan pasif olsa da görünür)
    get activeAreas(): RequestApplicationAreaResponse[] {
        return areasForApplication(this.areas, this.form.applicationId, this.request.applicationAreaId);
    }

    get activePriorities(): RequestPriorityResponse[] {
        return this.priorities.filter(p => !p.isBlocked || p.id === this.form.priorityId);
    }

    get activeStatuses(): RequestStatusResponse[] {
        return this.statuses.filter(s => !s.isBlocked || s.id === this.form.statusId);
    }

    // Talebin atanan kişisi listede yoksa (rolü alınmış) seçim boş görünmesin diye ayrıca gösterilir.
    get missingAssigneeName(): string {
        const assignedUserId = this.request.assignedUserId;
        if (!assignedUserId || this.assigneesLoading || this.assignees.some(a => a.userId === assignedUserId)) return '';
        return fullName(this.request.assignedUserName, this.request.assignedUserLastName) || t('Atanan kişi');
    }

    onApplicationChange(): void {
        const category = this.categories.find(c => c.id === this.form.categoryId);
        if (category && !this.isCategoryAllowed(category)) this.form.categoryId = '';
        // Alanlar yüklendiyse başka uygulamanın alanı temizlenir; yüklenmediyse uygulama değişince alan kalkar
        const keepArea = this.areas.length
            ? isAreaOfApplication(this.areas, this.form.applicationAreaId, this.form.applicationId)
            : this.form.applicationId === (this.request.applicationId ?? '');
        if (!keepArea) this.form.applicationAreaId = '';
    }

    private isCategoryAllowed(category: RequestCategoryResponse): boolean {
        return !category.applicationId || category.applicationId === this.form.applicationId;
    }

    showError(field: RequiredField): boolean {
        return this.saveAttempted && !this.form[field].trim();
    }

    private get isValid(): boolean {
        return !!(this.form.subject.trim() && this.form.categoryId && this.form.priorityId && this.form.statusId);
    }

    @HostListener('document:keydown.escape')
    cancel(): void {
        if (!this.saving) this.cancelled.emit();
    }

    async save(): Promise<void> {
        if (this.saving) return;
        this.saveAttempted = true;
        if (!this.isValid) return;

        const body: UpdateUserRequestRequest = {
            subject: this.form.subject.trim(),
            description: this.form.description.trim(),
            applicationId: this.form.applicationId || null,
            applicationAreaId: (this.form.applicationId && this.form.applicationAreaId) || null,
            categoryId: this.form.categoryId,
            priorityId: this.form.priorityId,
            statusId: this.form.statusId,
            assignedUserId: this.form.assignedUserId || null,
            isBlocked: this.form.isBlocked,
        };

        this.saving = true;
        try {
            await this.requestService.update(this.request.id, body);
            this.toast('success', t('Talep güncellendi.'));
            this.saved.emit();
        } catch (err) {
            this.toast('error', this.describeError(err) || t('Talep güncellenemedi.'));
        } finally {
            this.saving = false;
        }
    }

    private toast(icon: 'success' | 'error', title: string): void {
        Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: icon === 'error' ? 4000 : 2200 });
    }

    private describeError(err: unknown): string {
        const httpError = err as { status?: number; error?: { message?: string; title?: string } } | null;
        if (httpError?.status === 0) return t('Sunucuya bağlanılamadı.');
        return httpError?.error?.message || httpError?.error?.title || '';
    }
}
