import { Routes } from '@angular/router';
import { RolesPage } from './roles/roles';
import { MenusPage } from './menus/menus';
import { MailSettingsPage } from './mail-settings/mail-settings';
import { CloudinarySettingsPage } from './cloudinary-settings/cloudinary-settings';
import { AwsS3SettingsPage } from './aws-s3-settings/aws-s3-settings';
import { RoleAssignmentsPage } from './role-assignments/role-assignments';
import { RoleMenusPage } from './role-menus/role-menus';
import { RequestCategoriesPage } from './request-categories/request-categories';
import { RequestApplicationsPage } from './request-applications/request-applications';
import { RequestApplicationAreasPage } from './request-application-areas/request-application-areas';
import { RequestPrioritiesPage } from './request-priorities/request-priorities';
import { RequestStatusesPage } from './request-statuses/request-statuses';
import { CannedRepliesPage } from './canned-replies/canned-replies';
import { UserRequestsPage } from './user-requests/user-requests';
import { RequestDraftsPage } from './request-drafts/request-drafts';
import { UserRequestDetailPage } from './user-requests/user-request-detail';
import { CompaniesPage } from './companies/companies';
import { CompanyDetailPage } from './companies/company-detail';
import { CompanyContactsPage } from './company-contacts/company-contacts';
import { ContactTypesPage } from './contact-types/contact-types';
import { UserLabelsPage } from './user-labels/user-labels';
import { CompanyRequestSettingsPage } from './company-request-settings/company-request-settings';
import { WorkingHoursPage } from './working-hours/working-hours';
import { FirmSettingsPage } from './firm-settings/firm-settings';
import { ApiKeysPage } from './api-keys/api-keys';
import { ApiUsageReportPage } from './reports/api-usage-report/api-usage-report';
import { ApiDocsPage } from './api-docs/api-docs';
import { OnboardingPage } from './onboarding/onboarding';
import { AgentTasksPage } from './agent-tasks/agent-tasks';
import { ClaudeSessionsPage } from './claude-sessions/claude-sessions';
import { ClaudeSessionDetailPage } from './claude-sessions/claude-session-detail';
import { UserTypesPage } from './user-types/user-types';
import { RequestResponsiblesPage } from './request-responsibles/request-responsibles';
import { AppLogsPage } from './app-logs/app-logs';
import { SiteContentPage } from './site-content/site-content';
import { PlatformFirmsPage } from './platform-firms/platform-firms';
import { CompanyReportPage } from './reports/company-report/company-report';
import { ApplicationReportPage } from './reports/application-report/application-report';
import { TimeReportPage } from './reports/time-report/time-report';
import { AgentReportPage } from './reports/agent-report/agent-report';
import { Profile } from '@/app/views/apps/users/profile/profile';
import { ReleaseNotesPage } from '@/app/views/release-notes/release-notes';
import { AuthGuard } from '@/app/core/guards/auth.guard';

export const ADMIN_ROUTES: Routes = [
    // ── Destek Merkezi ──────────────────────────────────────────────────────
    {
        path: 'admin/user-requests',
        component: UserRequestsPage,
        data: { title: 'Destek Taleplerim' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-drafts',
        component: RequestDraftsPage,
        data: { title: 'Taslaklar' },
        canActivate: [AuthGuard],
    },
    // Tüm Talepler sayfası kaldırıldı (01.12.2026); eski bağlantılar ":id" rotasına düşmesin diye listeye yönlenir
    { path: 'admin/user-requests/all', redirectTo: 'admin/user-requests', pathMatch: 'full' },
    {
        path: 'admin/user-requests/:id',
        component: UserRequestDetailPage,
        data: { title: 'Talep Detayı' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-applications',
        component: RequestApplicationsPage,
        data: { title: 'Talep Uygulamaları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-application-areas',
        component: RequestApplicationAreasPage,
        data: { title: 'Hata Alanları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-categories',
        component: RequestCategoriesPage,
        data: { title: 'Talep Kategorileri' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-responsibles',
        component: RequestResponsiblesPage,
        data: { title: 'Talep Sorumluları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-statuses',
        component: RequestStatusesPage,
        data: { title: 'Talep Durumları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/request-priorities',
        component: RequestPrioritiesPage,
        data: { title: 'Talep Öncelikleri' },
        canActivate: [AuthGuard],
    },
    // Talep detayındaki yanıt kutusunun ortak hazır metinleri (yalnız yönetici)
    {
        path: 'admin/canned-replies',
        component: CannedRepliesPage,
        data: { title: 'Hazır Yanıtlar' },
        canActivate: [AuthGuard],
    },

    // ── Raporlar (yalnız yönetici) ──────────────────────────────────────────
    // Dönemde açılan taleplerden tarayıcıda hesaplanır; dönem / şirket / uygulama adreste tutulur
    {
        path: 'admin/reports/companies',
        component: CompanyReportPage,
        data: { title: 'Şirket Bazlı Rapor' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/reports/applications',
        component: ApplicationReportPage,
        data: { title: 'Uygulama Bazlı Rapor' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/reports/hours',
        component: TimeReportPage,
        data: { title: 'Saat ve Gün Yoğunluğu' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/reports/agents',
        component: AgentReportPage,
        data: { title: 'Temsilci Performansı' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/reports/api-usage',
        component: ApiUsageReportPage,
        data: { title: 'API Kullanımı' },
        canActivate: [AuthGuard],
    },

    // ── Şirket ──────────────────────────────────────────────────────────────
    {
        path: 'admin/company-detail',
        component: CompanyDetailPage,
        data: { title: 'Şirket Bilgileri' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/companies',
        component: CompaniesPage,
        data: { title: 'Müşterilerim' },
        canActivate: [AuthGuard],
    },
    // Yöneticinin seçtiği şirketi yönettiği detay; guard :id'yi atar, yetki "Müşterilerim" (eski adıyla Şirketler) menüsünden gelir
    {
        path: 'admin/companies/:id',
        component: CompanyDetailPage,
        data: { title: 'Şirket Detayı' },
        canActivate: [AuthGuard],
    },
    // Şirketlerin AnyDesk / telefon vb. iletişim bilgileri ve bu bilgilerin tipleri (yalnız yönetici)
    {
        path: 'admin/company-contacts',
        component: CompanyContactsPage,
        data: { title: 'Şirket İletişim Bilgileri' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/contact-types',
        component: ContactTypesPage,
        data: { title: 'İletişim Tipleri' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/user-labels',
        component: UserLabelsPage,
        data: { title: 'Kullanıcı Etiketleri' },
        canActivate: [AuthGuard],
    },
    // Şirketin talep açabileceği uygulamalar ve öncelik seviyesi (yalnız yönetici)
    {
        path: 'admin/company-request-settings',
        component: CompanyRequestSettingsPage,
        data: { title: 'Şirket Talep Ayarları' },
        canActivate: [AuthGuard],
    },
    // Destek ekibinin mesai saatleri; mesai dışı talepte müşteriye bildirilir (yalnız yönetici)
    {
        path: 'admin/working-hours',
        component: WorkingHoursPage,
        data: { title: 'Mesai Saatleri' },
        canActivate: [AuthGuard],
    },
    {
        // Geliştirici API'si: firma yöneticisi ve şirket kullanıcısı
        path: 'admin/api-keys',
        component: ApiKeysPage,
        data: { title: 'API Anahtarları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/api-docs',
        component: ApiDocsPage,
        data: { title: 'API Dokümanı' },
        canActivate: [AuthGuard],
    },
    {
        // Firmanın kendi ayarları (talep formu); yalnız firma yöneticisi
        path: 'admin/firm-settings',
        component: FirmSettingsPage,
        data: { title: 'Firma Ayarları' },
        canActivate: [AuthGuard],
    },
    {
        // Yeni firmanın kurulum sihirbazı; menüde gizli kayıtla yalnız firma yöneticisine açık
        path: 'admin/onboarding',
        component: OnboardingPage,
        data: { title: 'Kurulum Sihirbazı' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/agent-tasks',
        component: AgentTasksPage,
        data: { title: 'Otomatik Görevler' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/claude-sessions',
        component: ClaudeSessionsPage,
        data: { title: 'Claude Oturumları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/claude-sessions/:id',
        component: ClaudeSessionDetailPage,
        data: { title: 'Claude Oturumu' },
        canActivate: [AuthGuard],
    },

    // ── Sistem Yönetimi ─────────────────────────────────────────────────────
    {
        path: 'admin/user-types',
        component: UserTypesPage,
        data: { title: 'Kullanıcı Tipleri' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/roles',
        component: RolesPage,
        data: { title: 'Roller' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/role-assignments',
        component: RoleAssignmentsPage,
        data: { title: 'Rol Atamaları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/menus',
        component: MenusPage,
        data: { title: 'Menüler' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/role-menus',
        component: RoleMenusPage,
        data: { title: 'Menü Atamaları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/mail-settings',
        component: MailSettingsPage,
        data: { title: 'Mail Ayarları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/aws-s3-settings',
        component: AwsS3SettingsPage,
        data: { title: 'AWS S3 Ayarları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/cloudinary-settings',
        component: CloudinarySettingsPage,
        data: { title: 'Cloudinary Ayarları' },
        canActivate: [AuthGuard],
    },
    {
        path: 'admin/app-logs',
        component: AppLogsPage,
        data: { title: 'Sistem Logları' },
        canActivate: [AuthGuard],
    },
    // Tanıtım sitesinin planları, sayfa metinleri ve iletişim formu alıcıları (yalnız Platform Yöneticisi)
    {
        path: 'admin/site-content',
        component: SiteContentPage,
        data: { title: 'Tanıtım Sitesi' },
        canActivate: [AuthGuard],
    },
    // Abone firmalar: plan, kullanım, engel (A11; yalnız Platform Yöneticisi)
    {
        path: 'admin/platform/firms',
        component: PlatformFirmsPage,
        data: { title: 'Abone Firmalar' },
        canActivate: [AuthGuard],
    },

    // ── Kullanıcı ───────────────────────────────────────────────────────────
    {
        path: 'users/profile',
        component: Profile,
        data: { title: 'Profil' },
        canActivate: [AuthGuard],
    },
    {
        path: 'release-notes',
        component: ReleaseNotesPage,
        data: { title: 'Sürüm Notları' },
        canActivate: [AuthGuard],
    },
];
