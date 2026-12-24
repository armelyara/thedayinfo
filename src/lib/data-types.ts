// src/lib/data-types.ts

// This file contains only the type definitions
// to avoid circular imports or the inclusion of unwanted server/client code.

export type Profile = {
    name: string;
    biography: string;
    imageUrl: string;
};

export type Comment = {
    id: number;
    author: string;
    text: string;
    avatar: string;
    email?: string;
    parentId?: number | null;
    likes?: number;
};

export type ViewHistory = {
    date: string;
    views: number;

};

export type ArticleImage = {
    src: string;
    alt: string;
    aiHint?: string;
};

export type Publication = {
    slug: string;
    title: string;
    author: string;
    description: string;
    content: string;
    coverImage: ArticleImage;
    // Storage object path of the private PDF (served only through the gated
    // download API). Empty until the PDF has been generated.
    pdfPath: string;
    fileSize?: number;
    publishedAt: string;
    status: 'published' | 'draft';
};

export type Article = {
    slug: string;
    title: string;
    title_en?: string;
    author: string;
    category: string;
    publishedAt: string;
    status: 'published';
    image: ArticleImage;
    content: string;
    content_en?: string;
    seoTitle?: string;
    metaDescription?: string;
    views: number;
    comments: Comment[];
    viewHistory: ViewHistory[];
    scheduledFor?: string | null;
};

export type Category = {
    name: string;
    slug: string;
};

export type Subscriber = {
    email: string;
    name?: string;
    subscribedAt: string;
    status: 'active' | 'inactive' | 'unsubscribed';
    unsubscribeToken?: string;
    consentAt?: string;
    policyVersion?: string;
    // Explicit opt-in to receive newsletter emails. When undefined (legacy
    // subscribers created before this field existed), the value is treated as
    // `false` by the newsletter filter — strict opt-in, no implicit consent.
    newsletterOptIn?: boolean;
    preferences?: {
        frequency: 'daily' | 'weekly' | 'monthly' | 'immediate';
        categories: string[];
    };
};

export type Draft = {
    id: string;
    title: string;
    author: string;
    category: string;
    content: string;
    image?: Partial<ArticleImage>;
    seoTitle?: string;
    metaDescription?: string;
    scheduledFor?: string | Date | null;
    lastSaved: string;
    createdAt: string;
    status: 'draft' | 'scheduled';
    originalArticleSlug?: string;
    // Captured when scheduling a re-publication of an already-published article:
    // if true, the cron publish job will email subscribers; if false/undefined
    // the re-publication is silent. Immediate "Publier maintenant" reads the
    // value straight from the form instead of this field.
    notifySubscribers?: boolean;
};

export type Project = {
    slug: string;
    title: string;
    title_en?: string;
    description: string;
    description_en?: string;
    fullDescription: string;
    fullDescription_en?: string;
    seoTitle?: string;
    metaDescription?: string;
    image: ArticleImage;
    technologies: string[];
    status: 'terminé' | 'en-cours' | 'maintenance';
    startDate: string;
    endDate?: string;
    githubUrl?: string;
    demoUrl?: string;
    blogArticleSlug?: string;
    // Optional desktop download targets rendered as a "Télécharger" card on the project page.
    downloadMacUrl?: string;
    downloadWinUrl?: string;
    downloadVersion?: string;
    // Optional "Comment installer ?" copy, rendered as plain text with
    // preserved line breaks. When empty, the installation details block is hidden.
    installInstructions?: string;
    createdAt: string;
    updatedAt: string;
};
