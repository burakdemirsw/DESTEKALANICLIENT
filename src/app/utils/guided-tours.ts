// Ekranı karartıp alanları sırayla gösteren yardım turları ("Talep Nasıl Açılır?"). Yalnız veri: turu
// GuidedTourService yürütür, components/guided-tour çizer. Yeni tur buraya eklenir; hedef öğeye sayfada
// data-tour="..." verilir.

export type GuidedTourId = 'new-request';

export interface GuidedTourStep {
    /** Hedef öğenin data-tour değeri ([data-tour="..."] ile bulunur). */
    target: string;
    title: string;
    text: string;
    /** Hedef yoksa beklenmeden atlanır (role ya da ayara göre görünen alanlar). Zorunlu adımın hedefi gelmezse tur kapanır. */
    optional?: boolean;
    /** İleri'ye basınca hedefe tıklanır (örn. formu açan düğme); kullanıcı hedefe kendisi tıklarsa da sonraki adıma geçilir. */
    clickOnNext?: boolean;
}

export interface GuidedTour {
    id: GuidedTourId;
    title: string;
    /** Turun çalıştığı sayfa: başka sayfadan başlatılınca önce oraya gidilir, sayfadan çıkılınca tur kapanır. */
    route: string;
    steps: GuidedTourStep[];
}

/** Hedef öğe bekleme süreleri (ms): olağan adım ve bir tıklamadan sonra açılan (form gibi) adım. */
export const GUIDED_TOUR_TARGET_WAIT_MS = 1500;
export const GUIDED_TOUR_AFTER_CLICK_WAIT_MS = 6000;

export const GUIDED_TOURS: Record<GuidedTourId, GuidedTour> = {
    'new-request': {
        id: 'new-request',
        title: 'Talep Nasıl Açılır?',
        route: '/admin/user-requests',
        steps: [
            {
                target: 'new-request-button',
                title: 'Yeni Talep',
                text: 'Talep açmak için bu düğmeye basın. "İleri"ye basarsanız talep formu sizin için açılır.',
                clickOnNext: true,
            },
            {
                target: 'request-company',
                title: 'Şirket',
                text: 'Bir müşteri adına talep açacaksanız şirketini seçin; kendi talebiniz için "Kendi şirketim" kalsın.',
                optional: true,
            },
            {
                target: 'request-application',
                title: 'Uygulama',
                text: 'Sorunu yaşadığınız uygulamayı seçin. Talebiniz bu uygulamanın destek ekibine iletilir.',
            },
            {
                target: 'request-area',
                title: 'Hata Alanı',
                text: 'Sorun uygulamanın hangi bölümündeyse seçin. Emin değilseniz boş bırakabilirsiniz.',
                optional: true,
            },
            {
                target: 'request-category',
                title: 'Kategori',
                text: 'Talebinizin türünü seçin. Doğru kategori, talebin doğru kişiye daha hızlı ulaşmasını sağlar.',
            },
            {
                target: 'request-priority',
                title: 'Aciliyet',
                text: 'Sorun işinizi durduruyorsa daha yüksek aciliyeti seçin.',
                optional: true,
            },
            {
                target: 'request-subject',
                title: 'Konu',
                text: 'Sorunu birkaç kelimeyle özetleyin. Örneğin: "Sipariş faturalaşmıyor".',
            },
            {
                target: 'request-description',
                title: 'Açıklama',
                text: 'Hangi ekranda ne yaptığınızı, ne beklediğinizi ve ne olduğunu yazın. Ekran görüntüsünü buraya Ctrl+V ile yapıştırabilirsiniz.',
            },
            {
                target: 'request-checklist',
                title: 'Kontrol Listesi',
                text: 'Talebinizde birden çok iş varsa her birini ayrı madde olarak yazın. Bu alan isteğe bağlıdır.',
                optional: true,
            },
            {
                target: 'request-page-url',
                title: 'Sorunun Yaşandığı Sayfa',
                text: 'Sorunu yaşadığınız sayfanın adresini tarayıcının adres çubuğundan kopyalayıp yapıştırın. Bu alan isteğe bağlıdır.',
                optional: true,
            },
            {
                target: 'request-contact',
                title: 'İletişim Tercihi',
                text: 'Destek ekibinin size nasıl ulaşmasını istediğinizi seçin. Bu alan isteğe bağlıdır.',
                optional: true,
            },
            {
                target: 'request-attachments',
                title: 'Dosya Ekleri',
                text: 'Ekran görüntüsü ya da dosya eklemek için "Dosya Seç"e basın veya dosyayı bu pencereye sürükleyin.',
            },
            {
                target: 'request-submit',
                title: 'Gönder',
                text: 'Bilgileri doldurup "Talebi Gönder"e basın. Talebinizin durumunu Destek Taleplerim sayfasından izleyebilirsiniz.',
            },
        ],
    },
};
