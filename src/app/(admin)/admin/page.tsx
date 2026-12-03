
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  PlusCircle,
  FileText,
  Eye,
  MessageCircle,
  Mail,
  UserCheck,
  TrendingUp,
  UserCircle,
  BarChart3,
  Trash2,
  FolderGit2,
  Link2,
  Check,
  Search,
  BookOpen
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AdminCommentsModal } from '@/components/admin/admin-comments-modal';
import type { Article, Subscriber } from '@/lib/data-types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { deleteArticleAction } from './actions';


type DashboardStats = {
  totalArticles: number;
  publishedArticles: number;
  totalViews: number;
  totalComments: number;
  totalSubscribers: number;
  activeSubscribers: number;
};

const ARTICLES_PAGE_SIZE = 5;

export default function AdminDashboard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalArticles: 0,
    publishedArticles: 0,
    totalViews: 0,
    totalComments: 0,
    totalSubscribers: 0,
    activeSubscribers: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [isCommentsModalOpen, setIsCommentsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(ARTICLES_PAGE_SIZE);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  const filteredArticles = searchQuery.trim()
    ? articles.filter((a) => {
        const q = searchQuery.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      })
    : articles;
  const visibleArticles = filteredArticles.slice(0, visibleCount);
  const remainingCount = filteredArticles.length - visibleArticles.length;

  useEffect(() => {
    // Verify session validity first
    const verifySession = async () => {
      try {
        const response = await fetch('/api/auth-check');
        const data = await response.json();

        if (!data.authenticated) {
          // Session is invalid, clear it and redirect to login
          await fetch('/api/logout', { method: 'POST' });
          window.location.href = '/login';
          return;
        }

        // Session is valid, proceed with loading dashboard
        fetchDashboardData();

        // Déclencher la vérification des articles programmés
        fetch('/api/cron/publish-articles', {
          method: 'POST',
          headers: {
            'X-Internal-Request': 'true' // Ajout du header pour l'autorisation
          }
        })
          .then(res => res.json())
          .then(data => {
            if (data.results && data.results.some((r: any) => r.status === 'success')) {
              console.log('De nouveaux articles ont été publiés, rafraîchissement des données...');
              fetchDashboardData(); // Rafraîchir les données si des articles ont été publiés
            } else {
              console.log('Vérification des articles programmés terminée. Aucun changement.');
            }
          })
          .catch(error => console.error('Erreur lors du déclenchement du cron:', error));
      } catch (error) {
        console.error('Error verifying session:', error);
        // On error, redirect to login
        window.location.href = '/login';
      }
    };

    verifySession();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const articlesResponse = await fetch('/api/admin/articles');
      if (!articlesResponse.ok) {
        throw new Error('Failed to fetch articles');
      }
      const articlesData: Article[] = await articlesResponse.json();
      setArticles(articlesData);

      const subscribersResponse = await fetch('/api/subscribers');
      if (!subscribersResponse.ok) {
        throw new Error('Failed to fetch subscribers');
      }
      const subscribersData: Subscriber[] = await subscribersResponse.json();

      const totalViews = articlesData.reduce((sum, article) => sum + article.views, 0);
      const totalComments = articlesData.reduce((sum, article) => sum + (article.comments?.length || 0), 0);
      const publishedArticles = articlesData.filter((article) => article.status === 'published').length;
      const activeSubscribers = subscribersData.filter((sub) => sub.status === 'active').length;

      setStats({
        totalArticles: articlesData.length,
        publishedArticles,
        totalViews,
        totalComments,
        totalSubscribers: subscribersData.length,
        activeSubscribers
      });
    } catch (error) {
      console.error('Erreur lors du chargement du dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteClick = (article: Article) => {
    setArticleToDelete(article);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!articleToDelete) return;

    const result = await deleteArticleAction(articleToDelete.slug);

    if (result.success) {
      toast({
        title: 'Article supprimé',
        description: `L'article "${articleToDelete.title}" a été supprimé.`,
      });
      fetchDashboardData(); // Re-fetch data
    } else {
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: result.error || 'Impossible de supprimer l\'article.',
      });
    }

    setIsDeleteDialogOpen(false);
    setArticleToDelete(null);
  };

  const handleCopyLink = async (article: Article, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click
    const baseUrl = window.location.origin;
    const articleUrl = `${baseUrl}/blog/${article.slug}`;

    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopiedSlug(article.slug);
      toast({
        title: 'Lien copié !',
        description: 'Le lien de l\'article a été copié dans le presse-papiers.',
      });

      // Reset copied state after 2 seconds
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Erreur',
        description: 'Impossible de copier le lien.',
      });
    }
  };


  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Chargement des statistiques...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-headline font-bold text-foreground">
            Tableau de Bord Admin
          </h1>
          <p className="text-muted-foreground mt-2">
            Vue d'ensemble de votre site d'actualités
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <Link href="/admin/profile" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto flex items-center gap-2">
              <UserCircle className="w-4 h-4" />
              Modifier le Profil
            </Button>
          </Link>
          <Link href="/admin/create-article" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto flex items-center gap-2">
              <PlusCircle className="w-4 h-4" />
              Nouvel Article
            </Button>
          </Link>
        </div>
      </div>

      {/* Cartes de statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Articles</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalArticles}</div>
            <p className="text-xs text-muted-foreground">
              {stats.publishedArticles} publiés
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vues</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalViews.toLocaleString('fr-FR')}</div>
            <p className="text-xs text-muted-foreground">
              Toutes les pages
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Abonnés Actifs</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.activeSubscribers}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalSubscribers} au total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Commentaires</CardTitle>
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalComments}</div>
            <p className="text-xs text-muted-foreground">
              Toutes interactions
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href="/admin/subscribers">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Gérer les Abonnés
              </CardTitle>
              <CardDescription>
                Consultez et gérez votre liste d'abonnés
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href="/admin/projects">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderGit2 className="w-5 h-5" />
                Gérer les Projets
              </CardTitle>
              <CardDescription>
                Ajoutez ou modifiez vos projets
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href="/admin/drafts">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Gérer les Brouillons
              </CardTitle>
              <CardDescription>
                Accédez à vos articles en cours
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href="/admin/reflexions">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Gérer les Réflexions
              </CardTitle>
              <CardDescription>
                Publiez des essais à télécharger en PDF
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>

        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <Link href="/admin/stats">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Statistiques Avancées
              </CardTitle>
              <CardDescription>
                Analysez les performances de votre site
              </CardDescription>
            </CardHeader>
          </Link>
        </Card>
      </div>

      {/* Articles récents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Articles
          </CardTitle>
          <CardDescription>
            Gérez tous vos articles ({articles.length} au total)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {articles.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucun article trouvé</p>
              <Link href="/admin/create-article">
                <Button className="mt-4">Créer votre premier article</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher par titre, auteur ou catégorie..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(ARTICLES_PAGE_SIZE);
                  }}
                  className="pl-9"
                />
              </div>

              {filteredArticles.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  Aucun article ne correspond à votre recherche.
                </div>
              ) : (
                visibleArticles.map((article) => (
                <div
                  key={article.slug}
                  className="relative group"
                >
                  <Link
                    href={article.status === 'published' ? `/blog/${article.slug}` : `/admin/edit/${article.slug}`}
                    className="block"
                  >
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer lg:pr-[26rem]">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-medium break-words">{article.title}</h3>
                          <Badge variant={article.status === 'published' ? 'default' : 'secondary'}>
                            {article.status === 'published' ? 'Publié' : article.status === 'scheduled' ? 'Programmé' : 'Brouillon'}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>Par {article.author}</span>
                          <span className="hidden sm:inline">•</span>
                          <span>{article.category}</span>
                          <span className="hidden sm:inline">•</span>
                          <span>{format(new Date(article.publishedAt), 'dd/MM/yyyy', { locale: fr })}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {article.views.toLocaleString('fr-FR')} vues
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2 lg:mt-0 lg:absolute lg:right-4 lg:top-1/2 lg:-translate-y-1/2 lg:flex-nowrap z-10">
                    {article.status === 'published' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => handleCopyLink(article, e)}
                        className="relative"
                      >
                        {copiedSlug === article.slug ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Link2 className="w-4 h-4" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedArticle(article);
                        setIsCommentsModalOpen(true);
                      }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {article.comments?.length || 0}
                    </Button>
                    <Link href={`/admin/stats/${article.slug}`} onClick={(e) => e.stopPropagation()}>
                      <Button variant="outline" size="sm">
                        <TrendingUp className="w-4 h-4" />
                      </Button>
                    </Link>
                    <Link href={`/admin/edit/${article.slug}`} onClick={(e) => e.stopPropagation()}>
                      <Button variant="outline" size="sm">
                        Modifier
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteClick(article);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                ))
              )}

              {filteredArticles.length > ARTICLES_PAGE_SIZE && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Affichage de {visibleArticles.length} sur {filteredArticles.length} articles
                  </p>
                  <div className="flex gap-2">
                    {remainingCount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setVisibleCount((c) => c + ARTICLES_PAGE_SIZE)
                        }
                      >
                        Voir plus ({Math.min(remainingCount, ARTICLES_PAGE_SIZE)})
                      </Button>
                    )}
                    {remainingCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setVisibleCount(filteredArticles.length)}
                      >
                        Tout afficher
                      </Button>
                    )}
                    {visibleCount > ARTICLES_PAGE_SIZE && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setVisibleCount(ARTICLES_PAGE_SIZE)}
                      >
                        Réduire
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de commentaires admin */}
      {selectedArticle && (
        <AdminCommentsModal
          isOpen={isCommentsModalOpen}
          onClose={() => {
            setIsCommentsModalOpen(false);
            setSelectedArticle(null);
          }}
          articleSlug={selectedArticle.slug}
          articleTitle={selectedArticle.title}
          comments={selectedArticle.comments}
          onCommentsUpdate={(newComments) => {
            setArticles(prev =>
              prev.map(a =>
                a.slug === selectedArticle.slug
                  ? { ...a, comments: newComments }
                  : a
              )
            );
          }}
        />
      )}

      {/* Dialog de confirmation de suppression */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. L'article "{articleToDelete?.title}" sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}