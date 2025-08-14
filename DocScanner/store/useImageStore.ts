import { create } from "zustand";

interface ImageStore {
  images: string[];
  addImages: (uris: string[]) => void;
  removeImage: (index: number) => void;
  clearImages: () => void;
  setImages: (newImages: string[]) => void;
}

export const useImageStore = create<ImageStore>((set) => ({
  images: [],
  addImages: (uris) =>
    set((state) => ({ images: [...state.images, ...uris] })),
  removeImage: (index) =>
    set((state) => ({
      images: state.images.filter((_, i) => i !== index),
    })),
  clearImages: () => set({ images: [] }),
  setImages: (newImages) => set({ images: newImages }),
}));
