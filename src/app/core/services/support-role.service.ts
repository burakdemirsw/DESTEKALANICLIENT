import { Injectable } from '@angular/core';
import { RolesService } from './roles.service';
import { UserMenuService } from './user-menu.service';
import { RequestResponsiblesService } from './request-responsibles.service';
import { RoleUserResponse } from '../models/role/role.models';
import { RequestResponsibleUser } from '../models/request-responsible/request-responsible.models';

// Rol adları API'de ve talep ekranlarında kullanılır, değiştirilmez (bkz. CLAUDE.md "Proje Kapsamı").
// API'deki SupportRoleNames ile aynı tutulur: API'nin yetki vermediği rol burada da ekran açmaz.
const FIRM_ADMIN_ROLE_NAMES = ['destek alanı yönetici', 'destek alanı yöneticisi'];
const AGENT_ROLE_NAMES = ['destek temsilcisi'];
const PLATFORM_ADMIN_ROLE_NAMES = ['platform yöneticisi'];
const CUSTOMER_ROLE_NAMES = ['destek alanı'];

export interface SupportRoleInfo {
    /** Destek personeli (firma yöneticisi ya da destek temsilcisi): firmanın tüm taleplerini görür ve yanıtlar. */
    isAdmin: boolean;
    /** Talep açan şirket kullanıcısı. */
    isCustomer: boolean;
    /** Firma yöneticisi ("Destek Alanı Yönetici"): tanımları, ayarları ve kullanıcıları yönetir. */
    isFirmAdmin: boolean;
    /** Platform yöneticisi: menü, rol, log, mail / dosya ayarları. */
    isPlatformAdmin: boolean;
}

const NO_ROLES: SupportRoleInfo = { isAdmin: false, isCustomer: false, isFirmAdmin: false, isPlatformAdmin: false };

// Giriş yapan kullanıcının destek rolünü ve talep atanabilecek destek personelini verir.
// Sonuç oturum boyunca saklanır; hata olursa saklanmaz, sonraki çağrı yeniden dener.
@Injectable({ providedIn: 'root' })
export class SupportRoleService {
    private rolesCache: { userId: string; promise: Promise<SupportRoleInfo> } | null = null;
    private adminUserIdsCache: Promise<string[]> | null = null;

    constructor(
        private rolesService: RolesService,
        private userMenuService: UserMenuService,
        private requestResponsiblesService: RequestResponsiblesService,
    ) {}

    getCurrentRoles(): Promise<SupportRoleInfo> {
        const userId = this.userMenuService.getUserIdFromToken() ?? '';
        if (!userId) {
            return Promise.resolve(NO_ROLES);
        }
        if (this.rolesCache?.userId !== userId) {
            this.rolesCache = { userId, promise: this.loadRoles(userId) };
        }
        return this.rolesCache.promise;
    }

    // Talep atanabilecek destek personelinin (yönetici, temsilci) id'leri; alınamazsa boş liste döner
    // (çağıran sayfa o durumda tüm kullanıcıları gösterir).
    getAdminUserIds(): Promise<string[]> {
        if (!this.adminUserIdsCache) {
            this.adminUserIdsCache = this.loadAdminUserIds().catch(() => {
                this.adminUserIdsCache = null;
                return [];
            });
        }
        return this.adminUserIdsCache;
    }

    private async loadRoles(userId: string): Promise<SupportRoleInfo> {
        try {
            const response = await this.rolesService.getRolesByUser(userId);
            const names = toArray<RoleUserResponse>(response?.data).map(role => normalizeRoleName(role.roleDescription));
            const has = (roleNames: string[]) => names.some(name => roleNames.includes(name));
            const isFirmAdmin = has(FIRM_ADMIN_ROLE_NAMES);
            return {
                isAdmin: isFirmAdmin || has(AGENT_ROLE_NAMES),
                isCustomer: has(CUSTOMER_ROLE_NAMES),
                isFirmAdmin,
                isPlatformAdmin: has(PLATFORM_ADMIN_ROLE_NAMES),
            };
        } catch {
            this.rolesCache = null;
            return NO_ROLES;
        }
    }

    // Sorumlu adayları API'de destek personelidir (RequestResponsibles/candidates; temsilciye de açık)
    private async loadAdminUserIds(): Promise<string[]> {
        const response = await this.requestResponsiblesService.getCandidates();
        return toArray<RequestResponsibleUser>(response?.data).map(candidate => candidate.userId);
    }
}

function normalizeRoleName(name: string | null | undefined): string {
    return (name ?? '').trim().toLowerCase();
}

function toArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) return value as T[];
    const wrapped = value as { $values?: T[]; items?: T[] } | null;
    return wrapped?.$values ?? wrapped?.items ?? [];
}
