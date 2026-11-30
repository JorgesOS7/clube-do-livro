import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type HiddenReason } from "@/api";

export const useComments = (postId: string) =>
  useQuery({ queryKey: ["comments", postId], queryFn: () => api.listComments(postId) });

export function useCommentActions(postId: string) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["comments", postId] });
    qc.invalidateQueries({ queryKey: ["post", postId] });
  };
  const onError = (e: Error) => toast.error(e.message);

  const add = useMutation({
    mutationFn: (i: { body: string; parentId: string | null }) => api.addComment({ postId, ...i }),
    onSuccess: refresh, onError,
  });
  const like = useMutation({ mutationFn: (id: string) => api.toggleCommentLike(id), onSuccess: refresh, onError });
  const hide = useMutation({
    mutationFn: (v: { id: string; reason: HiddenReason }) => api.setCommentHidden(v.id, true, v.reason),
    onSuccess: (_d, v) => {
      refresh();
      toast("Comentário ocultado", {
        duration: 8000,
        action: { label: "Desfazer", onClick: () => api.setCommentHidden(v.id, false).then(refresh) },
      });
    },
    onError,
  });
  const unhide = useMutation({
    mutationFn: (id: string) => api.setCommentHidden(id, false),
    onSuccess: () => { refresh(); toast.success("Comentário reexibido"); }, onError,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteComment(id),
    onSuccess: () => { refresh(); toast.success("Comentário excluído"); }, onError,
  });
  return { add, like, hide, unhide, remove };
}
