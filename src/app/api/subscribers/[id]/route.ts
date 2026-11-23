import { NextRequest, NextResponse } from 'next/server';
import { updateSubscriberStatus, deleteSubscriber, getSubscriberByEmail } from '@/lib/data-admin';
import { requireAdminRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// RGPD data portability: a subscriber can export their own data with their token.
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'Token requis' }, { status: 403 });
  }
  const subscriber = await getSubscriberByEmail(params.id);
  if (!subscriber) {
    return NextResponse.json({ error: 'Abonné non trouvé' }, { status: 404 });
  }
  if (subscriber.unsubscribeToken !== token) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 403 });
  }
  // Return the subscriber's own data (token excluded).
  const { unsubscribeToken: _omit, ...data } = subscriber;
  return NextResponse.json(data, {
    headers: { 'Content-Disposition': 'attachment; filename="mes-donnees-thedayinfo.json"' },
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { status, token, action } = body; // ← Récupérer le token depuis le body

    // RGPD right to erasure: token-gated permanent deletion of own data.
    if (action === 'erase') {
      if (!token) {
        return NextResponse.json({ error: 'Token requis' }, { status: 403 });
      }
      const subscriber = await getSubscriberByEmail(params.id);
      if (!subscriber) {
        return NextResponse.json({ error: 'Abonné non trouvé' }, { status: 404 });
      }
      if (subscriber.unsubscribeToken !== token) {
        return NextResponse.json({ error: 'Token invalide' }, { status: 403 });
      }
      await deleteSubscriber(params.id);
      return NextResponse.json({ success: true, message: 'Vos données ont été supprimées définitivement.' });
    }

    if (!status || !['active', 'unsubscribed'].includes(status)) {
      return NextResponse.json(
        { error: 'Status invalide' },
        { status: 400 }
      );
    }
    
    // ✅ Pour le désabonnement public, vérifier le token
    if (status === 'unsubscribed') {
        // Vérifier que le token est fourni
        if (!token) {
          return NextResponse.json(
            { error: 'Token de désabonnement requis' },
            { status: 403 }
          );
        }

        // Récupérer le subscriber pour vérifier le token
        const subscriber = await getSubscriberByEmail(params.id);
        
        if (!subscriber) {
          return NextResponse.json(
            { error: 'Abonné non trouvé' },
            { status: 404 }
          );
        }

        // Vérifier que le token correspond
        if (subscriber.unsubscribeToken !== token) {
          return NextResponse.json(
            { error: 'Token de désabonnement invalide' },
            { status: 403 }
          );
        }

        // Token valide, procéder au désabonnement
        await updateSubscriberStatus(params.id, 'unsubscribed');
        return NextResponse.json({ 
          success: true,
          message: 'Vous avez été désabonné avec succès' 
        });
    }

    // ✅ Pour toute autre action (réactivation), exiger l'authentification admin
    const decodedClaims = await requireAdminRequest(request);
    if (!decodedClaims) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    await updateSubscriberStatus(params.id, status);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur lors de la mise à jour:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const decodedClaims = await requireAdminRequest(request);
  if (!decodedClaims) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  try {
    await deleteSubscriber(params.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur lors de la suppression:', error);
    return NextResponse.json(
      { error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}