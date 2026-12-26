import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Globe,
  MapPin,
  Navigation,
  Phone,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Translations } from '../i18n/translations';
import { CommunityReview, PlaceItem } from '../types';

interface PlaceDetailModalProps {
  place: PlaceItem;
  user: User | null;
  isSaved: boolean;
  isInRoute: boolean;
  onClose: () => void;
  onToggleSave: (place: PlaceItem) => void;
  onAddToRoute: (place: PlaceItem) => void;
  onSignIn: () => void;
  t: Translations;
}

export function PlaceDetailModal({
  place,
  user,
  isSaved,
  isInRoute,
  onClose,
  onToggleSave,
  onAddToRoute,
  onSignIn,
  t,
}: PlaceDetailModalProps) {
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingReviews(true);
      setReviewError(null);
      try {
        const q = query(
          collection(db, 'reviews'),
          where('visibility', '==', 'public'),
          where('placeId', '==', place.id),
          limit(25)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const rows: CommunityReview[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityReview, 'id'>),
        }));
        setReviews(rows);
      } catch (err) {
        if (!cancelled) {
          console.error('Review load error:', err);
          setReviews([]);
        }
      } finally {
        if (!cancelled) setLoadingReviews(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [place.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    const cleanComment = comment.trim().slice(0, 800);
    if (cleanComment.length < 3) return;
    setSubmitting(true);
    setReviewError(null);
    const authorName = (user.displayName || 'Malang Visitor').trim().slice(0, 60);
    const payload = {
      ownerId: user.uid,
      authorName,
      placeId: place.id.slice(0, 200),
      placeName: place.name.slice(0, 140),
      category: place.category,
      rating,
      comment: cleanComment,
      visibility: 'public' as const,
      createdAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, 'reviews'), payload);
      setReviews((prev) => [
        {
          id: ref.id,
          ...payload,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setComment('');
      setRating(5);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'reviews');
      } catch (wrapped) {
        setReviewError(
          wrapped instanceof Error ? 'Unable to submit review. Please try again.' : 'Error'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl border border-[#E2E6E4] bg-white shadow-2xl atlas-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header image if available */}
        <div className="relative">
          {place.photoUrl ? (
            <div className="h-52 w-full bg-[#E8ECEA] overflow-hidden">
              <img
                src={place.photoUrl}
                alt={place.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="h-24 w-full bg-[#EFF3F1]" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute top-3 right-3 h-9 w-9 flex items-center justify-center rounded-lg bg-white/95 text-[#14211E] border border-[#E2E6E4] hover:bg-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Primary Info */}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#566561]">
              <span className="capitalize">{place.category}</span>
              <span aria-hidden="true">·</span>
              <span>{place.areaLabel}</span>
              {place.openNow !== null && place.openNow !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={place.openNow ? 'text-[#0D6E52] font-medium' : 'text-[#566561]'}>
                    {place.openNow ? t.openNow : t.closedNow}
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#14211E] leading-tight">
              {place.name}
            </h2>

            {place.rating !== undefined && (
              <div className="mt-2 flex items-center gap-1.5 text-sm text-[#14211E] tabular-nums">
                <Star className="h-4 w-4 fill-[#B47B2B] text-[#B47B2B]" aria-hidden="true" />
                <span className="font-semibold">{place.rating.toFixed(1)}</span>
                {place.userRatingCount !== undefined && (
                  <span className="text-[#566561]">
                    ({place.userRatingCount.toLocaleString()} {t.reviews})
                  </span>
                )}
              </div>
            )}

            {place.editorialSummary && (
              <p className="mt-3 text-sm leading-relaxed text-[#566561]">
                {place.editorialSummary}
              </p>
            )}

            <div className="mt-4 space-y-1.5 text-sm text-[#566561]">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#0D6E52]" aria-hidden="true" />
                <span>{place.address}</span>
              </div>
              {place.phone && (
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#566561]" aria-hidden="true" />
                  <span>{place.phone}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                {place.websiteUri && (
                  <a
                    href={place.websiteUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0D6E52] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    Website
                  </a>
                )}
                {place.googleMapsUri && (
                  <a
                    href={place.googleMapsUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0D6E52] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Open in Google Maps
                  </a>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onAddToRoute(place)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  isInRoute
                    ? 'bg-[#EEF4F1] text-[#0D6E52] border border-[#C6DDD4]'
                    : 'bg-[#0D6E52] text-white hover:bg-[#095640]'
                }`}
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                {isInRoute ? t.inRoute : t.directions}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(place)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-[#B47B2B] bg-[#FAF4EA] text-[#8E5F1F]'
                    : 'border-[#E2E6E4] bg-white text-[#14211E] hover:bg-[#F7F8F7]'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isSaved ? 'fill-[#B47B2B] text-[#B47B2B]' : ''}`}
                  aria-hidden="true"
                />
                {isSaved ? t.saved : t.saveGem}
              </button>
            </div>
          </div>

          {/* Community Reviews (Firestore) */}
          <div className="border-t border-[#E2E6E4] pt-5">
            <h3 className="font-display text-base font-semibold text-[#14211E]">
              {t.communityReviews}
            </h3>

            {user ? (
              <form onSubmit={handleSubmit} className="mt-3 space-y-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? 'fill-[#B47B2B] text-[#B47B2B]'
                            : 'text-[#CBD4D0]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs text-[#566561] tabular-nums">{rating}/5</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={800}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t.reviewPlaceholder}
                  className="w-full rounded-lg border border-[#D4DBD7] px-3 py-2 text-sm text-[#14211E] focus:border-[#0D6E52] focus:outline-none resize-none"
                />
                {reviewError && (
                  <p className="text-xs text-red-700">{reviewError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting || comment.trim().length < 3}
                  className="rounded-lg bg-[#0D6E52] px-4 py-2 text-xs font-medium text-white hover:bg-[#095640] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? '...' : t.submitReview}
                </button>
              </form>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F7F8F7] border border-[#E2E6E4] px-4 py-3 text-sm text-[#566561]">
                <span>{t.signInToReview}</span>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="rounded-lg bg-white border border-[#D4DBD7] px-3 py-1.5 text-xs font-medium text-[#14211E] hover:bg-[#EEF1EF] cursor-pointer whitespace-nowrap"
                >
                  {t.signIn}
                </button>
              </div>
            )}

            <div className="mt-4 divide-y divide-[#EEF1EF]">
              {loadingReviews ? (
                <p className="py-3 text-xs text-[#566561]">{t.loadingPlaces}</p>
              ) : reviews.length === 0 ? (
                <p className="py-3 text-xs text-[#566561]">{t.noCommunityReviews}</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#14211E]">{rev.authorName}</span>
                        <span aria-hidden="true" className="text-[#CBD4D0]">·</span>
                        <span className="font-mono tabular-nums text-[#B47B2B]">
                          {rev.rating.toFixed(1)} ★
                        </span>
                      </div>
                      {user?.uid === rev.ownerId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          aria-label={t.delete}
                          className="p-1 text-[#566561] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#566561] leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live Google Maps Reviews */}
          {place.googleReviews && place.googleReviews.length > 0 && (
            <div className="border-t border-[#E2E6E4] pt-5">
              <h3 className="font-display text-base font-semibold text-[#14211E]">
                {t.googleReviews}
              </h3>
              <div className="mt-3 divide-y divide-[#EEF1EF]">
                {place.googleReviews.map((gr, idx) => (
                  <div key={`${gr.author}-${idx}`} className="py-3">
                    <div className="flex items-center gap-2 text-xs text-[#566561]">
                      <span className="font-semibold text-[#14211E]">{gr.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-[#B47B2B]">{gr.rating} ★</span>
                      <span aria-hidden="true">·</span>
                      <span>{gr.relativeTime}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#566561] leading-relaxed">{gr.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
