import { useMutation } from "@tanstack/react-query";
import { sourceRepository } from "@/features/source/repository";

export function useDeleteSource() {
  return useMutation(sourceRepository.destroy());
}
