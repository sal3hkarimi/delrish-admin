import type { SimpleEntityLimits } from "@/lib/schemas/simple-entity";

export type SimpleEntityKind = "collection" | "tag" | "type";

export interface SimpleEntityConfig {
    kind: SimpleEntityKind;
    label: string;
    singular: string;
    newLabel: string;
    href: string;
    nameLabel: string;
    namePlaceholder: string;
    descriptionPlaceholder: string;
    listDescription: string;
    emptyTitle: string;
    emptyDescription: string;
    deleteWarning: string;
    limits: SimpleEntityLimits;
}

export const SIMPLE_ENTITY_CONFIGS: Record<
    SimpleEntityKind,
    SimpleEntityConfig
> = {
    collection: {
        kind: "collection",
        label: "مجموعه‌ها",
        singular: "مجموعه",
        newLabel: "مجموعهٔ تازه",
        href: "/collections",
        nameLabel: "نام مجموعه",
        namePlaceholder: "مثلاً دیوان کمپانی",
        descriptionPlaceholder:
            "چند جمله دربارهٔ این مجموعه، منبع یا گردآورندهٔ آن…",
        listDescription:
            "دیوان‌ها و گزیده‌هایی که آثار در آن‌ها گردآوری می‌شوند.",
        emptyTitle: "هنوز مجموعه‌ای نساخته‌اید",
        emptyDescription:
            "مجموعه‌ها برای گروه‌بندی آثار به کار می‌روند. نخستین مجموعه را بسازید.",
        deleteWarning:
            "اگر آثاری به این مجموعه وابسته باشند، ممکن است سرور حذف را نپذیرد.",
        limits: { nameMin: 1, nameMax: 255, slugMax: 255, descriptionMax: 2000 }
    },
    tag: {
        kind: "tag",
        label: "برچسب‌ها",
        singular: "برچسب",
        newLabel: "برچسب تازه",
        href: "/tags",
        nameLabel: "نام برچسب",
        namePlaceholder: "مثلاً عاشقانه",
        descriptionPlaceholder: "کوتاه بنویسید این برچسب برای چه شعرهایی است…",
        listDescription: "برچسب‌های موضوعی برای دسته‌بندی آزاد اشعار.",
        emptyTitle: "هنوز برچسبی نساخته‌اید",
        emptyDescription:
            "با برچسب‌ها می‌توانید مضمون‌ها را مشخص کنید؛ نخستین برچسب را بسازید.",
        deleteWarning:
            "اگر برچسب به آثاری نسبت داده شده باشد، ممکن است سرور حذف را نپذیرد.",
        limits: { nameMin: 2, nameMax: 255, slugMax: 255, descriptionMax: 1000 }
    },
    type: {
        kind: "type",
        label: "انواع شعر",
        singular: "نوع شعر",
        newLabel: "نوع شعر تازه",
        href: "/types",
        nameLabel: "نام نوع شعر",
        namePlaceholder: "مثلاً غزل، رباعی یا مثنوی",
        descriptionPlaceholder: "ویژگی‌های این قالب شعری…",
        listDescription: "قالب‌های شعری مانند غزل، قصیده، رباعی و مثنوی.",
        emptyTitle: "هنوز نوع شعری تعریف نشده است",
        emptyDescription:
            "هر شعر باید یک نوع داشته باشد؛ نخستین قالب را بسازید.",
        deleteWarning:
            "اگر شعری از این نوع وجود داشته باشد، ممکن است سرور حذف را نپذیرد.",
        limits: { nameMin: 1, nameMax: 255, slugMax: 255, descriptionMax: 2000 }
    }
};
