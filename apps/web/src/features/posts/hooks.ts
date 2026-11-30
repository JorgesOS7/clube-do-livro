import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type ReactionKind } from "@/api";

export const usePosts = () => useQuery({ queryKey: ["posts"], queryFn: () => api.listPosts() });
export const usePost = (id: string) => useQuery({ queryKey: ["post", id], queryFn: () => api.getPost(id) });

export function useCreatePost(onDone?: (id: string) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createPost,
    onSuccess: (p) => { qc.invalidateQueries({ queryKey: ["posts"] }); toast.success("Post publicado"); onDone?.(p.id); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useToggleReaction(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (k: ReactionKind) => api.toggleReaction(postId, k),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["post", postId] }); qc.invalidateQueries({ queryKey: ["posts"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
}
