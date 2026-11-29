import { indexPostImageLater } from "@/lib/visual-embedding";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { linkErrorKey } from "@/lib/link-safety";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/lib/i18n";
import { PostForm, type PostFormData } from "@/components/PostForm";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cleanStyles } from "@/lib/styles";
import { cleanTags } from "@/lib/tags";

import { BRAND_NAME } from "@/lib/site";
export const Route = createFileRoute("/_authenticated/dashboard/post/$id/edit")({
  head: () => ({ meta: [{ title: `Éditer post — ${BRAND_NAME}` }] }),
  component: EditPost,
});

function EditPost() {
  const { id } = Route.useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["edit-post", id],
    queryFn: async (): Promise<PostFormData | null> => {
      const { data: post } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
      if (!post) return null;
      const { data: products } = await supabase
        .from("products").select("*").eq("post_id", id).order("position", { ascending: true });
      return {
        title: post.title,
        tiktok_url: post.tiktok_url ?? "",
        cover_image: post.cover_image ?? "",
        styles: cleanStyles(post.styles),
        tags: cleanTags((post as { tags?: string[] }).tags),
        visual_tags: (post as { visual_tags?: string[] }).visual_tags ?? [],
        visual_tags_rejected: (post as { visual_tags_rejected?: string[] }).visual_tags_rejected ?? [],
        products: (products ?? []).map((p) => ({
          id: p.id,
          brand: p.brand ?? "",
          brand_id: p.brand_id ?? null,
          name: p.name,
          price: p.price ?? "",
          image_url: p.image_url ?? "",
          affiliate_link: p.affiliate_link ?? "",
          manual: !p.affiliate_link,
          description: p.description ?? "",
          stock_status: (p.stock_status as "in_stock" | "out_of_stock" | null) ?? null,
          stock_manual: !!p.stock_manual,
        })),
      };
    },
  });

  async function onSubmit(form: PostFormData) {
    setLoading(true);
    const { error } = await supabase.from("posts").update({
      title: form.title,
      tiktok_url: form.tiktok_url || null,
      cover_image: form.cover_image || null,
      styles: form.styles,
      tags: form.tags,
      visual_tags: form.visual_tags,
      visual_tags_rejected: form.visual_tags_rejected,
      // Nouvelle photo : nouvelle miniature (ou aucune si elle n'a pas pu être faite) ; même photo : inchangé
      ...(form.cover_meta
        ? { cover_thumb: form.cover_meta.thumb, cover_w: form.cover_meta.w, cover_h: form.cover_meta.h, cover_color: form.cover_meta.color }
        : form.cover_image !== data?.cover_image
          ? { cover_thumb: null, cover_w: null, cover_h: null, cover_color: null }
          : {}),
      // Nouvelle photo : résultat de la vérification ; même photo : on ne touche à rien
      ...(form.topic_check ? { topic_check: form.topic_check } : {}),
    } as never).eq("id", id);
    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    // Replace products: delete all then insert
    await supabase.from("products").delete().eq("post_id", id);
    if (form.products.length > 0) {
      const { error: e2 } = await supabase.from("products").insert(
        form.products.map((p, i) => ({
          post_id: id,
          brand: p.brand || null,
          brand_id: p.brand_id || null,
          name: p.name,
          price: p.price || null,
          image_url: p.image_url || null,
          affiliate_link: p.manual ? null : p.affiliate_link,
          description: p.manual ? (p.description ?? "").trim() || null : null,
          stock_status: p.manual ? null : (p.stock_status ?? null),
          stock_manual: !p.manual && !!p.stock_manual,
          position: i,
        }))
      );
      if (e2) {
        setLoading(false);
        toast.error(linkErrorKey(e2.message) ? t(linkErrorKey(e2.message)!) : e2.message);
        return;
      }
    }

    indexPostImageLater(id, form.cover_image);
    setLoading(false);
    toast.success(t("editPost.postUpdated"));
    navigate({ to: "/dashboard" });
  }

  if (isLoading) {
    return <main className="mx-auto max-w-2xl px-4 py-6"><Skeleton className="h-96 w-full" /></main>;
  }
  if (!data) {
    return <main className="mx-auto max-w-2xl px-4 py-6 text-muted-foreground">{t("editPost.postNotFound")}</main>;
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <PostForm initial={data} onSubmit={onSubmit} submitLabel={t("editPost.save")} loading={loading} mode="edit" />
    </main>
  );
}
