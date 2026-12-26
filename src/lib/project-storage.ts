export type StoredImageKey = "base" | "artwork" | "mask" | "displacement" | "lighting";
export type StoredProject = {
  id: string;
  name: string;
  updatedAt: number;
  productKind: "apparel" | "drinkware" | "bags" | "wall-art";
  productId?: string;
  size?: string;
  color?: string;
  surface?: string;
  area: Record<"left" | "top" | "width" | "height", string>;
  format: string;
  quality: string;
  lightingOpacity: string;
  canvasDepth: string;
  canvasShadow: string;
  perspectiveJson: string;
  placement?: { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
  files: Partial<Record<StoredImageKey, { blob: Blob; name: string; type: string }>>;
};

const DATABASE = "moxy-local-projects";
const STORE = "projects";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local project storage."));
  });
}

export async function saveStoredProject(project: StoredProject): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(project);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not save project."));
      tx.onabort = () => reject(tx.error ?? new Error("Project save was aborted."));
    });
  } finally {
    db.close();
  }
}

export async function listStoredProjects(): Promise<Pick<StoredProject, "id" | "name" | "updatedAt">[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as StoredProject[])
        .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
        .sort((a, b) => b.updatedAt - a.updatedAt));
      request.onerror = () => reject(request.error ?? new Error("Could not list saved projects."));
    });
  } finally {
    db.close();
  }
}

export async function loadStoredProject(id: string): Promise<StoredProject | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
      request.onsuccess = () => resolve(request.result as StoredProject | undefined);
      request.onerror = () => reject(request.error ?? new Error("Could not load saved project."));
    });
  } finally {
    db.close();
  }
}


export async function deleteStoredProject(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not delete project."));
      tx.onabort = () => reject(tx.error ?? new Error("Project deletion was aborted."));
    });
  } finally {
    db.close();
  }
}
