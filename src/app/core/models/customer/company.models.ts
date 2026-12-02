export interface Company {
  id: string;
  name: string;
  taxNumber?: string;
  taxOffice?: string;
  tradeRegisterNo?: string;
  mersisNo?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
  countryId?: string;
  countryName?: string;
  cityId?: string;
  cityName?: string;
  districtId?: string;
  districtName?: string;
  neighbourhoodId?: string;
  neighbourhoodName?: string;
  address?: string;
  postalCode?: string;
  isBlocked: boolean;
  createdDate: string;
  updatedDate: string;
  // Tanıtım sitesindeki "Bizi kullanan firmalar" alanında gösterilir (yalnız firma yöneticisi değiştirir)
  showOnWebsite?: boolean;
}

export interface CreateCompanyRequest {
  name: string;
  taxNumber?: string | null;
  taxOffice?: string | null;
  tradeRegisterNo?: string | null;
  mersisNo?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  countryId?: string | null;
  cityId?: string | null;
  districtId?: string | null;
  neighbourhoodId?: string | null;
  address?: string | null;
  postalCode?: string | null;
  showOnWebsite?: boolean;
}

export interface UpdateCompanyRequest {
  name: string;
  taxNumber?: string | null;
  taxOffice?: string | null;
  tradeRegisterNo?: string | null;
  mersisNo?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  countryId?: string | null;
  cityId?: string | null;
  districtId?: string | null;
  neighbourhoodId?: string | null;
  address?: string | null;
  postalCode?: string | null;
  isBlocked: boolean;
  // Gönderilmezse değişmez
  showOnWebsite?: boolean | null;
}
