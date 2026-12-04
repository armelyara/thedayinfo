'use client';

import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ImageUpload } from '@/components/ui/image-upload';
import { RichTextEditor } from '@/components/rich-text-editor';
import { CalendarIcon, Code2, PenLine } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, setHours, setMinutes } from 'date-fns';
import { fr } from 'date-fns/locale';
import { categories } from '@/components/layout/main-layout';

type ArticleFormFieldsProps = {
  // Two call sites use slightly different (but field-compatible) Zod schemas for
  // the create vs edit flows, so the form type is intentionally loose here.
  form: UseFormReturn<any>;
  htmlMode: boolean;
  toggleHtmlMode: () => void;
  contentPlaceholder: string;
  scheduleDescription: string;
  isReflexion?: boolean;
};

/**
 * Shared field set for the article create and edit forms (title, author,
 * category, cover image, scheduling, content with HTML-mode toggle). Submit
 * logic, auto-save and action buttons stay in each page.
 */
export function ArticleFormFields({ form, htmlMode, toggleHtmlMode, contentPlaceholder, scheduleDescription, isReflexion = false }: ArticleFormFieldsProps) {
  return (
    <>
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{isReflexion ? "Titre (pour le lien et l'email — non affiché dans le PDF)" : 'Titre'}</FormLabel>
            <FormControl>
              <Input placeholder="L'avenir de l'IA" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {!isReflexion && (
        <FormField
          control={form.control}
          name="author"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Auteur</FormLabel>
              <FormControl>
                <Input placeholder="Jean Dupont" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      <FormField
        control={form.control}
        name="category"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Catégorie</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez une catégorie" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.slug} value={category.name}>
                    {category.name}
                  </SelectItem>
                ))}
                <SelectItem value="Réflexion">Réflexion</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="image"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <ImageUpload
                currentImage={field.value?.src}
                onImageSelect={(imageData) => {
                  form.setValue('image.src', imageData.src);
                  form.setValue('image.alt', form.getValues('title') || "Image de l'article");
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="scheduledFor"
        render={({ field }) => (
          <FormItem className="flex flex-col">
            <FormLabel>Programmer la Publication</FormLabel>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full sm:w-[240px] pl-3 text-left font-normal',
                        !field.value && 'text-muted-foreground'
                      )}
                    >
                      {field.value ? (
                        format(field.value, 'PPP', { locale: fr })
                      ) : (
                        <span>Choisissez une date</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value || undefined}
                    onSelect={(date) => {
                      if (!date) {
                        field.onChange(undefined);
                        return;
                      }
                      const now = new Date();
                      const isToday = date.toDateString() === now.toDateString();
                      const target = new Date(date);
                      if (field.value) {
                        target.setHours(field.value.getHours(), field.value.getMinutes(), 0, 0);
                      } else if (isToday) {
                        target.setHours(now.getHours(), now.getMinutes() + 5, 0, 0);
                      } else {
                        target.setHours(9, 0, 0, 0);
                      }
                      field.onChange(target);
                    }}
                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              {field.value && (
                <Input
                  type="time"
                  className="w-full sm:w-[120px]"
                  value={format(field.value, 'HH:mm')}
                  onChange={(e) => {
                    if (!field.value || !e.target.value) return;
                    const [h, m] = e.target.value.split(':');
                    const hours = parseInt(h, 10);
                    const minutes = parseInt(m, 10);
                    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
                    const newDate = setMinutes(setHours(field.value, hours), minutes);
                    field.onChange(newDate);
                  }}
                />
              )}
            </div>
            <FormDescription>{scheduleDescription}</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="content"
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center justify-between mb-2">
              <FormLabel className="mb-0">Contenu</FormLabel>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleHtmlMode}
                className="flex items-center gap-2 text-xs"
              >
                {htmlMode ? (
                  <>
                    <PenLine className="h-3.5 w-3.5" />
                    Éditeur classique
                  </>
                ) : (
                  <>
                    <Code2 className="h-3.5 w-3.5" />
                    Importer HTML/CSS/JS
                  </>
                )}
              </Button>
            </div>

            <FormControl>
              {htmlMode ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Collez votre code HTML complet ci-dessous. Le CSS et le JS intégrés seront préservés lors de la publication.
                  </p>
                  <textarea
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder={'<h1>Mon article</h1>\n<style>...</style>\n<script>...</script>'}
                    className="w-full min-h-[400px] rounded-md border border-input bg-muted/40 px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                    spellCheck={false}
                  />
                  {field.value && (
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Aperçu :</p>
                      <iframe
                        srcDoc={field.value}
                        sandbox="allow-scripts"
                        className="w-full rounded-md border bg-white"
                        style={{ minHeight: '400px' }}
                        title="Aperçu de l'article"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <RichTextEditor
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={contentPlaceholder}
                  height={500}
                />
              )}
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="rounded-lg border p-4 space-y-4">
        <p className="text-sm font-medium">SEO (optionnel)</p>
        <FormField
          control={form.control}
          name="seoTitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Titre SEO</FormLabel>
              <FormControl>
                <Input placeholder="Laisser vide = titre de l'article" {...field} value={field.value ?? ''} />
              </FormControl>
              <FormDescription>Ce qui s'affiche dans l'onglet et sur Google (~60 caractères).</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="metaDescription"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Méta-description</FormLabel>
              <FormControl>
                <textarea
                  {...field}
                  value={field.value ?? ''}
                  placeholder="Laisser vide = extrait automatique du contenu"
                  className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-y"
                  maxLength={200}
                />
              </FormControl>
              <FormDescription>Le résumé affiché sous le titre dans Google (~150-160 caractères).</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
