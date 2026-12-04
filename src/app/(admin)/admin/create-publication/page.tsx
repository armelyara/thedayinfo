import { redirect } from 'next/navigation';

// Réflexions are now authored in the blog editor (choose the "Réflexion"
// category there). This former standalone page redirects to keep old links working.
export default function CreatePublicationRedirect() {
  redirect('/admin/create-article');
}
