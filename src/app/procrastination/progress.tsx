import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import BottomNav from '@/components/BottomNav';
import {
  describeMoodiPhotoError,
  getMoodiPhotoUrl,
  uploadMoodiPhoto,
} from '@/lib/storage';
import {
  listProgressPhotoReferences,
  publishMoodiEvent,
  saveProgressPhotoReference,
} from '@/lib/notifications';
import { useAuth } from '@/lib/useAuth';
import {
  BreakdownProgress,
  BreakdownStep,
  useAppState,
} from '../../moodiBrain/useAppState';
import { compressPhotoUri } from '../../moodiBrain/compressPhoto';
import { MOODI_THEME } from '../../theme/moodiTheme';

const defaultTask = 'Clean My Desk';
const defaultCategory = 'Home / Cleaning';
function isOwnedPhotoPath(
  path: string | null,
  userId: string | null
): path is string {
  return Boolean(userId && path?.startsWith(`${userId}/`));
}

type BreakdownStepWithPhoto = BreakdownStep & { photoUri?: string | null };
type BreakdownProgressWithStagePhotos = BreakdownProgress & {
  stagePhotoPaths?: Record<string, string>;
};

function getStagePhotoPaths(
  progress: BreakdownProgress | undefined
): Record<string, string> {
  const stagePhotoPaths = (
    progress as BreakdownProgressWithStagePhotos | undefined
  )?.stagePhotoPaths;
  const paths = { ...stagePhotoPaths };
  [20, 40, 60, 80].forEach((percentage, index) => {
    const step = progress?.steps[index] as BreakdownStepWithPhoto | undefined;
    if (!paths[String(percentage)] && step?.photoUri) {
      paths[String(percentage)] = step.photoUri;
    }
  });
  return paths;
}

const cleaningSteps: BreakdownStep[] = [
  {
    id: 'remove-trash',
    label: 'Remove trash',
    description: 'Papers, wrappers, and unnecessary items.',
    icon: 'delete-outline',
    complete: false,
  },
  {
    id: 'put-books-away',
    label: 'Put books away',
    description: 'Books, notebooks, and supplies.',
    icon: 'book-open-variant',
    complete: false,
  },
  {
    id: 'organize-papers',
    label: 'Organize loose papers',
    description: 'Sort and file important documents.',
    icon: 'file-document-multiple-outline',
    complete: false,
  },
  {
    id: 'remove-cups',
    label: 'Remove cups and unnecessary items',
    description: 'Clear cups and anything you no longer need.',
    icon: 'cup-outline',
    complete: false,
  },
  {
    id: 'wipe-desk',
    label: 'Wipe and organize the desk',
    description: 'Wipe the surface and put essentials in order.',
    icon: 'broom',
    complete: false,
  },
];

const progressStages: {
  percentage: number;
  label: string;
}[] = [
  {
    percentage: 0,
    label: 'Before',
  },
  {
    percentage: 20,
    label: 'Trash removed',
  },
  {
    percentage: 40,
    label: 'Books put away',
  },
  {
    percentage: 60,
    label: 'Loose papers organized',
  },
  {
    percentage: 80,
    label: 'Cups and extra items removed',
  },
  {
    percentage: 100,
    label: 'After',
  },
];

function getStringParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function getErrorType(error: unknown) {
  return error instanceof Error ? error.name : 'UnknownError';
}

export default function ProgressScreen() {
  const params = useLocalSearchParams<{
    task?: string | string[];
    category?: string | string[];
    sessionId?: string | string[];
    taskId?: string | string[];
    beforePhotoUri?: string | string[];
  }>();
  const routeTask = getStringParam(params.task);
  const routeCategory = getStringParam(params.category);
  const taskName = routeTask || defaultTask;
  const categoryName = routeCategory || defaultCategory;
  const routeSessionId = getStringParam(params.sessionId);
  const routeTaskId = getStringParam(params.taskId) || null;
  const routeSession = useAppState((state) =>
    routeSessionId ? state.breakdownProgress[routeSessionId] : undefined
  );
  const routeSessionMatchesTask = routeSession
    ? routeSession.linkedTaskId && routeTaskId
      ? routeSession.linkedTaskId === routeTaskId
      : routeSession.taskName.trim().toLowerCase() ===
          taskName.trim().toLowerCase() &&
        routeSession.categoryName.trim().toLowerCase() ===
          categoryName.trim().toLowerCase()
    : true;
  const replacementSessionId = routeSessionId
    ? `${routeSessionId}:task:${
        routeTaskId || `${categoryName}:${taskName}`.trim().toLowerCase()
      }`
    : `${categoryName}:${taskName}`;
  const sessionId = routeSessionId
    ? routeSessionMatchesTask
      ? routeSessionId
      : replacementSessionId
    : `${categoryName}:${taskName}`;
  const beforePhotoParam = routeSessionMatchesTask
    ? getStringParam(params.beforePhotoUri) || null
    : null;

  return (
    <BreakdownContent
      key={`${sessionId}:${routeTaskId ?? ''}`}
      sessionId={sessionId}
      taskName={taskName}
      categoryName={categoryName}
      taskId={routeTaskId}
      beforePhotoParam={beforePhotoParam}
    />
  );
}

function BreakdownContent({
  sessionId,
  taskName,
  categoryName,
  taskId,
  beforePhotoParam,
}: {
  sessionId: string;
  taskName: string;
  categoryName: string;
  taskId: string | null;
  beforePhotoParam: string | null;
}) {
  const { user, loading: authLoading } = useAuth();
  const authUserId = user?.id ?? null;
  const authUserIdRef = useRef(authUserId);
  authUserIdRef.current = authUserId;
  const storedSession = useAppState(
    (state) => state.breakdownProgress[sessionId]
  );
  const inheritedBeforePhotoUri = useAppState((state) => {
    const activeSessionId = state.activeBreakdownSessionId;
    const activeSession = activeSessionId
      ? state.breakdownProgress[activeSessionId]
      : undefined;
    const sessions = Object.values(state.breakdownProgress);
    const matchingSession = [activeSession, ...sessions].find((candidate) => {
      if (
        !candidate ||
        !isOwnedPhotoPath(candidate.beforePhotoUri, authUserId)
      ) {
        return false;
      }
      if (taskId) return candidate.linkedTaskId === taskId;
      return (
        candidate.taskName.trim().toLowerCase() ===
          taskName.trim().toLowerCase() &&
        candidate.categoryName.trim().toLowerCase() ===
          categoryName.trim().toLowerCase()
      );
    });
    return matchingSession?.beforePhotoUri ?? null;
  });
  const saveBreakdownProgress = useAppState(
    (state) => state.saveBreakdownProgress
  );
  const treatsBalance = useAppState((state) => state.petSync.treatsBalance);
  const feedPet = useAppState((state) => state.feedPet);
  const saveProgressPhoto = useAppState(
    (state) => state.saveProgressPhoto
  );
  const setActiveBreakDownTask = useAppState(
    (state) => state.setActiveBreakDownTask
  );
  const linkedTask = useAppState((state) =>
    taskId
      ? state.tasks.find((task) => task.id === taskId)
      : state.tasks.find(
          (task) =>
            task.title.trim().toLowerCase() ===
            taskName.trim().toLowerCase()
        )
  );
  const { width } = useWindowDimensions();
  const wideLayout = width >= 820;
  const [steps, setSteps] = useState<BreakdownStepWithPhoto[]>(
    () => storedSession?.steps ?? cleaningSteps
  );
  const [beforePhotoUri, setBeforePhotoUri] = useState<string | null>(
    () =>
      storedSession?.beforePhotoUri ??
      beforePhotoParam ??
      inheritedBeforePhotoUri
  );
  const [afterPhotoUri, setAfterPhotoUri] = useState<string | null>(
    () => storedSession?.afterPhotoUri ?? null
  );
  const [resolvedAfterPhoto, setResolvedAfterPhoto] = useState<{
    path: string;
    ownerId: string;
    uri: string;
  } | null>(null);
  const [resolvedBeforePhoto, setResolvedBeforePhoto] = useState<{
    path: string;
    ownerId: string;
    uri: string;
  } | null>(null);
  const [resolvedMilestonePhotos, setResolvedMilestonePhotos] = useState<
    Record<string, { path: string; ownerId: string; uri: string | null }>
  >({});
  const [stagePhotoPaths, setStagePhotoPaths] = useState<
    Record<string, string>
  >(() => getStagePhotoPaths(storedSession));
  const [localStagePhotos, setLocalStagePhotos] = useState<
    Record<number, { ownerId: string; uri: string; storagePath?: string }>
  >({});
  const [stageUploadErrors, setStageUploadErrors] = useState<
    Record<number, string>
  >({});
  const [uploadingPhotoStage, setUploadingPhotoStage] = useState<
    number | null
  >(null);
  const [activePhotoStage, setActivePhotoStage] = useState<
    number | null
  >(null);
  const [photoLoadError, setPhotoLoadError] = useState<string | null>(null);
  const [beforePhotoLoadError, setBeforePhotoLoadError] = useState<string | null>(null);
  const [taskCompleted, setTaskCompleted] = useState(
    () => storedSession?.taskCompleted ?? false
  );
  const [earnedRewardPoints, setEarnedRewardPoints] = useState(
    () => storedSession?.earnedRewardPoints ?? 0
  );
  const [completionDate, setCompletionDate] = useState<string | null>(
    () => storedSession?.completionDate ?? null
  );
  const [taskPendingReview, setTaskPendingReview] = useState(
    () => linkedTask?.progress === 'pending-review'
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState<{
    source: ImageSourcePropType;
    label: string;
  } | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const cameraRef = useRef<CameraView>(null);
  const cameraOwnerIdRef = useRef<string | null>(null);
  const localStepChangesRef = useRef(false);
  const cameraRequestPendingRef = useRef(false);
  const photoMutationVersionRef = useRef(0);
  const bounce = useRef(new Animated.Value(0)).current;
  const sparkleOpacity = useRef(new Animated.Value(0.55)).current;
  const lastCompletedCount = useRef(
    steps.filter((step) => step.complete).length
  );
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    setExpandedPhoto(null);
    setCameraOpen(false);
    setCameraReady(false);
    cameraOwnerIdRef.current = null;
    setLocalStagePhotos({});
    setStageUploadErrors({});
    setActivePhotoStage(null);
  }, [authUserId]);

  useEffect(() => {
    if (
      !localStepChangesRef.current &&
      storedSession?.steps &&
      storedSession.steps !== steps
    ) {
      setSteps(storedSession.steps);
      lastCompletedCount.current = storedSession.steps.filter(
        (step) => step.complete
      ).length;
    }
  }, [steps, storedSession?.steps]);

  const beforePhotoPath = isOwnedPhotoPath(beforePhotoUri, authUserId)
    ? beforePhotoUri
    : null;
  const afterPhotoPath = isOwnedPhotoPath(afterPhotoUri, authUserId)
    ? afterPhotoUri
    : null;
  const resolvedAfterPhotoUri =
    afterPhotoPath &&
    resolvedAfterPhoto?.path === afterPhotoPath &&
    resolvedAfterPhoto.ownerId === authUserId
      ? resolvedAfterPhoto.uri
      : null;
  const resolvedBeforePhotoUri =
    beforePhotoPath &&
    resolvedBeforePhoto?.path === beforePhotoPath &&
    resolvedBeforePhoto.ownerId === authUserId
      ? resolvedBeforePhoto.uri
      : null;
  const displayBeforePhotoUri =
    localStagePhotos[0]?.ownerId === authUserId
      ? localStagePhotos[0].uri
      : resolvedBeforePhotoUri;
  const displayAfterPhotoUri =
    localStagePhotos[100]?.ownerId === authUserId
      ? localStagePhotos[100].uri
      : resolvedAfterPhotoUri;
  const isUploadingPhoto = uploadingPhotoStage !== null;
  const milestonePhotoPaths = useMemo(
    () =>
      progressStages
        .filter((stage) => stage.percentage > 0 && stage.percentage < 100)
        .map((stage) => {
          const storedPath = stagePhotoPaths[String(stage.percentage)] ?? null;
          return {
            percentage: stage.percentage,
            path: isOwnedPhotoPath(storedPath, authUserId)
              ? storedPath
              : null,
          };
        }),
    [authUserId, stagePhotoPaths]
  );

  useEffect(() => {
    const storedPaths = getStagePhotoPaths(storedSession);
    setStagePhotoPaths((current) => {
      let next = current;
      Object.entries(storedPaths).forEach(([percentage, path]) => {
        if (!next[percentage]) {
          if (next === current) next = { ...current };
          next[percentage] = path;
        }
      });
      return next;
    });
  }, [storedSession]);

  useEffect(() => {
    let active = true;
    const mutationVersion = photoMutationVersionRef.current;
    if (!authUserId || !sessionId) {
      return () => {
        active = false;
      };
    }

    const restorePhotos = async () => {
      try {
        const photos = await listProgressPhotoReferences(sessionId, taskId);
        if (
          !active ||
          authUserIdRef.current !== authUserId ||
          mutationVersion !== photoMutationVersionRef.current
        ) {
          return;
        }

        const ownedPhotos = photos.filter((photo) =>
          isOwnedPhotoPath(photo.storage_path, authUserId)
        );
        const byStage = new Map(
          ownedPhotos.map((photo) => [photo.milestone, photo.storage_path])
        );
        const beforePath = byStage.get(0);
        const afterPath = byStage.get(100);
        if (beforePath) setBeforePhotoUri(beforePath);
        if (afterPath) setAfterPhotoUri(afterPath);
        setStagePhotoPaths((current) => {
          const restored = { ...current };
          [20, 40, 60, 80].forEach((percentage) => {
            const path = byStage.get(percentage);
            if (path) restored[String(percentage)] = path;
          });
          return restored;
        });
      } catch (error) {
        if (active && authUserIdRef.current === authUserId) {
          console.warn('[ProgressPhoto] saved photo references could not be restored', {
            errorType: getErrorType(error),
          });
          setPhotoLoadError('Saved photo references could not be loaded.');
        }
      }
    };

    void restorePhotos();
    return () => {
      active = false;
    };
  }, [authUserId, sessionId, taskId]);

  useEffect(() => {
    if (isOwnedPhotoPath(beforePhotoUri, authUserId)) return;
    const fallbackPhoto = [beforePhotoParam, inheritedBeforePhotoUri].find(
      (path) => isOwnedPhotoPath(path, authUserId)
    );
    if (fallbackPhoto) setBeforePhotoUri(fallbackPhoto);
  }, [
    authUserId,
    beforePhotoParam,
    beforePhotoUri,
    inheritedBeforePhotoUri,
  ]);

  useEffect(() => {
    const savedAfterPhoto = storedSession?.afterPhotoUri ?? null;
    if (isOwnedPhotoPath(savedAfterPhoto, authUserId)) {
      setAfterPhotoUri(savedAfterPhoto);
    }
  }, [authUserId, storedSession?.afterPhotoUri]);

  const completedCount = steps.filter((step) => step.complete).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const canCompleteTask =
    completedCount === steps.length &&
    Boolean(afterPhotoPath) &&
    !isUploadingPhoto &&
    !stageUploadErrors[100] &&
    !taskCompleted &&
    !taskPendingReview &&
    Boolean(linkedTask);
  const afterPhotoNote = stageUploadErrors[100]
    ? 'Photo was not saved. Please retake it.'
    : uploadingPhotoStage === 100
      ? 'Saving your after photo…'
      : afterPhotoPath
        ? 'Your actual photo'
        : 'Capture after the cleaning steps';
  const encouragementMessages = [
    'A fresh start is enough for now. You can do this one small step at a time.',
    'Nice start! Every item you move is real progress.',
    'Look at you go—Mochi is cheering you on!',
    'You’re making space for what matters. Keep going at your own pace.',
    'So close! Your desk is getting clearer with every step.',
    'Look how far you’ve come! Your space is ready for its final photo.',
  ];
  const encouragement =
    encouragementMessages[Math.min(completedCount, encouragementMessages.length - 1)];

  useEffect(() => {
    let active = true;
    setResolvedBeforePhoto(null);
    setBeforePhotoLoadError(null);

    if (!beforePhotoPath || !authUserId) {
      return () => {
        active = false;
      };
    }

    const resolvePhoto = async () => {
      try {
        if (!active || authUserIdRef.current !== authUserId) return;

        const { url, error } = await getMoodiPhotoUrl(beforePhotoPath);
        if (error || !url) {
          throw new Error(error ?? 'Unable to load the saved before photo.');
        }

        if (active && authUserIdRef.current === authUserId) {
          setResolvedBeforePhoto({
            path: beforePhotoPath,
            ownerId: authUserId,
            uri: url,
          });
          setLocalStagePhotos((current) => {
            if (
              current[0]?.ownerId !== authUserId ||
              current[0].storagePath !== beforePhotoPath
            ) {
              return current;
            }
            const next = { ...current };
            delete next[0];
            return next;
          });
        }
      } catch (error) {
        if (active && authUserIdRef.current === authUserId) {
          const message =
            error instanceof Error ? error.message : 'Unable to load photo.';
          setBeforePhotoLoadError(message);
          console.error('[ProgressPhoto] signed URL resolution failed', {
            stage: 0,
            errorType: getErrorType(error),
          });
        }
      }
    };

    void resolvePhoto();
    return () => {
      active = false;
    };
  }, [authUserId, beforePhotoPath]);

  useEffect(() => {
    let active = true;
    setResolvedAfterPhoto(null);
    setPhotoLoadError(null);

    if (!afterPhotoPath || !authUserId) {
      return () => {
        active = false;
      };
    }

    const resolvePhoto = async () => {
      try {
        if (!active || authUserIdRef.current !== authUserId) return;

        const { url, error } = await getMoodiPhotoUrl(afterPhotoPath);
        if (error || !url) {
          throw new Error(error ?? 'Unable to load the saved after photo.');
        }

        if (
          active &&
          authUserIdRef.current === authUserId
        ) {
          setResolvedAfterPhoto({
            path: afterPhotoPath,
            ownerId: authUserId,
            uri: url,
          });
          setLocalStagePhotos((current) => {
            if (
              current[100]?.ownerId !== authUserId ||
              current[100].storagePath !== afterPhotoPath
            ) {
              return current;
            }
            const next = { ...current };
            delete next[100];
            return next;
          });
        }
      } catch (error) {
        if (active && authUserIdRef.current === authUserId) {
          const message =
            error instanceof Error ? error.message : 'Unable to load photo.';
          setPhotoLoadError(message);
          console.error('[ProgressPhoto] signed URL resolution failed', {
            stage: 100,
            errorType: getErrorType(error),
          });
        }
      }
    };

    void resolvePhoto();
    return () => {
      active = false;
    };
  }, [afterPhotoPath, authUserId]);

  useEffect(() => {
    let active = true;
    setResolvedMilestonePhotos({});

    if (!authUserId) {
      return () => {
        active = false;
      };
    }

    const resolveMilestonePhotos = async () => {
      const entries = await Promise.all(
        milestonePhotoPaths.map(async ({ percentage, path }) => {
          if (!path) return null;

          try {
            if (!active || authUserIdRef.current !== authUserId) return null;
            const { url, error } = await getMoodiPhotoUrl(path);
            if (error || !url) {
              throw new Error(error ?? 'Unable to load this milestone photo.');
            }
            return {
              percentage,
              photo: { path, ownerId: authUserId, uri: url },
            };
          } catch (error) {
            console.error(
              '[ProgressPhoto] signed URL resolution failed',
              { stage: percentage, errorType: getErrorType(error) }
            );
            return {
              percentage,
              photo: { path, ownerId: authUserId, uri: null },
            };
          }
        })
      );

      if (!active || authUserIdRef.current !== authUserId) return;

      const resolved: Record<
        string,
        { path: string; ownerId: string; uri: string | null }
      > = {};
      entries.forEach((entry) => {
        if (entry) resolved[String(entry.percentage)] = entry.photo;
      });
      setResolvedMilestonePhotos(resolved);
      setLocalStagePhotos((current) => {
        const next = { ...current };
        entries.forEach((entry) => {
          const percentage = entry?.percentage;
          if (
            entry?.photo.uri &&
            percentage !== undefined &&
            next[percentage]?.ownerId === authUserId &&
            next[percentage]?.storagePath === entry.photo.path
          ) {
            delete next[percentage];
          }
        });
        return next;
      });
    };

    void resolveMilestonePhotos();
    return () => {
      active = false;
    };
  }, [authUserId, milestonePhotoPaths]);

  useEffect(() => {
    setActiveBreakDownTask(taskName);
  }, [setActiveBreakDownTask, taskName]);

  useEffect(() => {
    setTaskPendingReview(linkedTask?.progress === 'pending-review');
  }, [linkedTask?.progress]);

  useEffect(() => {
    let isMounted = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) {
          setReduceMotion(enabled);
        }
      })
      .catch((error: unknown) => {
        console.error('Could not read the reduced-motion preference.', error);
      });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const latestStoredSession =
      useAppState.getState().breakdownProgress[sessionId];
    const progress: BreakdownProgressWithStagePhotos = {
      taskName,
      categoryName,
      ownerId: authUserId,
      steps,
      progressPercent,
      beforePhotoUri,
      afterPhotoUri,
      earnedRewardPoints,
      taskCompleted,
      completionDate,
      linkedTaskId:
        taskId ?? linkedTask?.id ?? latestStoredSession?.linkedTaskId ?? null,
      stagePhotoPaths: {
        ...getStagePhotoPaths(latestStoredSession),
        ...stagePhotoPaths,
      },
    };
    saveBreakdownProgress(sessionId, progress);
    localStepChangesRef.current = false;
  }, [
    afterPhotoUri,
    beforePhotoUri,
    categoryName,
    completionDate,
    earnedRewardPoints,
    progressPercent,
    saveBreakdownProgress,
    sessionId,
    stagePhotoPaths,
    steps,
    taskId,
    taskCompleted,
    taskName,
    linkedTask?.id,
  ]);

  useEffect(() => {
    if (reduceMotion) {
      bounce.setValue(0);
      sparkleOpacity.setValue(0.65);
      return;
    }

    const sparkleAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleOpacity, {
          toValue: 0.95,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(sparkleOpacity, {
          toValue: 0.3,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    sparkleAnimation.start();
    return () => sparkleAnimation.stop();
  }, [bounce, reduceMotion, sparkleOpacity]);

  useEffect(() => {
    if (
      reduceMotion ||
      completedCount <= lastCompletedCount.current
    ) {
      lastCompletedCount.current = completedCount;
      return;
    }

    lastCompletedCount.current = completedCount;
    Animated.sequence([
      Animated.timing(bounce, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(bounce, {
        toValue: 0,
        duration: 260,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [bounce, completedCount, reduceMotion]);

  const toggleStep = (stepId: string) => {
    if (taskCompleted) {
      return;
    }

    const targetStep = steps.find((step) => step.id === stepId);
    if (!targetStep) return;
    const nextCompletedCount =
      completedCount + (targetStep.complete ? -1 : 1);
    const nextProgressPercent = Math.round(
      (nextCompletedCount / steps.length) * 100
    );
    localStepChangesRef.current = true;
    setSteps((currentSteps) =>
      currentSteps.map((step) =>
        step.id === stepId ? { ...step, complete: !step.complete } : step
      )
    );
    if (
      nextProgressPercent > progressPercent &&
      [20, 40, 60, 80, 100].includes(nextProgressPercent)
    ) {
      void publishMoodiEvent({
        kind: 'milestone',
        title: `${nextProgressPercent}% cleaning progress`,
        body: `You completed another step for ${taskName}.`,
        eventKey: `progress:${sessionId}:${nextProgressPercent}`,
        taskId: taskId ?? linkedTask?.id ?? null,
        sessionId,
        milestone: nextProgressPercent,
        shareWithParents: Boolean(taskId || linkedTask?.id),
      }).catch((error) => {
        console.warn('[MoodiNotifications] cleaning milestone event failed', error);
      });
    }
  };

  const openPhotoCamera = async (photoStage: number) => {
    if (
      cameraOpen ||
      isUploadingPhoto ||
      cameraRequestPendingRef.current
    ) {
      console.warn('[ProgressPhoto] camera open skipped', {
        stage: photoStage,
        reason: cameraOpen
          ? 'camera_already_open'
          : isUploadingPhoto
            ? 'photo_upload_in_progress'
            : 'permission_request_in_progress',
      });
      return;
    }
    cameraRequestPendingRef.current = true;
    const requestedByUserId = authUserId;
    console.info('[ProgressPhoto] camera open requested', {
      stage: photoStage,
      permissionGranted: Boolean(permission?.granted),
    });

    setStageUploadErrors((current) => {
      const next = { ...current };
      delete next[photoStage];
      return next;
    });

    if (authLoading || !authUserId) {
      cameraRequestPendingRef.current = false;
      console.warn('[ProgressPhoto] camera open denied', {
        stage: photoStage,
        reason: authLoading ? 'auth_loading' : 'not_signed_in',
      });
      Alert.alert(
        'Sign in required',
        'Sign in to your Moodi account before saving a photo.'
      );
      return;
    }

    if (!permission?.granted) {
      try {
        const result = await requestPermission();
        console.info('[ProgressPhoto] camera permission result', {
          stage: photoStage,
          granted: result.granted,
        });
        if (!result.granted) {
          cameraRequestPendingRef.current = false;
          console.warn('[ProgressPhoto] camera open denied', {
            stage: photoStage,
            reason: 'permission_denied',
          });
          Alert.alert(
            'Camera permission needed',
            'Allow camera access to take a progress photo.'
          );
          return;
        }
      } catch (error) {
        cameraRequestPendingRef.current = false;
        console.error('[ProgressPhoto] camera permission failed', {
          stage: photoStage,
          errorType: getErrorType(error),
        });
        Alert.alert(
          'Camera permission error',
          error instanceof Error ? error.message : 'Please try again.'
        );
        return;
      }
    }

    if (
      !requestedByUserId ||
      authUserIdRef.current !== requestedByUserId
    ) {
      cameraRequestPendingRef.current = false;
      console.warn('[ProgressPhoto] camera open denied', {
        stage: photoStage,
        reason: 'account_changed',
      });
      Alert.alert(
        'Account changed',
        'Please reopen the camera from your current account.'
      );
      return;
    }

    cameraOwnerIdRef.current = requestedByUserId;
    setActivePhotoStage(photoStage);
    setCameraReady(false);
    setCameraOpen(true);
    cameraRequestPendingRef.current = false;
    console.info('[ProgressPhoto] camera opening', { stage: photoStage });
  };

  const openAfterCamera = () => {
    console.info('[ProgressPhoto] after photo button pressed', { stage: 100 });
    void openPhotoCamera(100);
  };
  const openStageCamera = (percentage: number) => {
    console.info('[ProgressPhoto] stage photo button pressed', {
      stage: percentage,
    });
    void openPhotoCamera(percentage);
  };

  const handleCameraButtonPress = async (button: 'Snap Photo' | 'Cancel') => {
    console.info('[ProgressPhoto] camera action pressed', {
      action: button === 'Snap Photo' ? 'capture' : 'cancel',
      stage: activePhotoStage,
    });
    if (button === 'Cancel') {
      if (isUploadingPhoto) return;
      setCameraOpen(false);
      setCameraReady(false);
      setActivePhotoStage(null);
      cameraOwnerIdRef.current = null;
      return;
    }

    if (!cameraReady) {
      console.warn('[ProgressPhoto] capture blocked', {
        stage: activePhotoStage,
        reason: 'camera_not_ready',
      });
      Alert.alert(
        'Camera is starting',
        'Wait for the camera preview, then try again.'
      );
      return;
    }

    const photoStage = activePhotoStage;
    const captureUserId = cameraOwnerIdRef.current;
    if (
      photoStage === null ||
      !captureUserId ||
      authUserIdRef.current !== captureUserId
    ) {
      setCameraOpen(false);
      setCameraReady(false);
      setActivePhotoStage(null);
      cameraOwnerIdRef.current = null;
      Alert.alert(
        'Account changed',
        'Please reopen the camera from your current account.'
      );
      return;
    }
    setUploadingPhotoStage(photoStage);
    setStageUploadErrors((current) => {
      const next = { ...current };
      delete next[photoStage];
      return next;
    });
    let capturedUri: string | null = null;
    let failurePhase: 'capture' | 'compression' | 'upload' = 'capture';
    try {
      const camera = cameraRef.current;
      if (!camera) {
        console.error('[ProgressPhoto] capture failed', {
          stage: photoStage,
          reason: 'camera_ref_unavailable',
        });
        setCameraOpen(false);
        setCameraReady(false);
        setActivePhotoStage(null);
        Alert.alert('Camera unavailable', 'Close the camera and try again.');
        return;
      }

      photoMutationVersionRef.current += 1;
      const photo = await camera.takePictureAsync();
      if (!photo) {
        console.error('[ProgressPhoto] capture failed', {
          stage: photoStage,
          reason: 'camera_returned_no_photo',
        });
        setCameraOpen(false);
        setCameraReady(false);
        setActivePhotoStage(null);
        Alert.alert('Photo not captured', 'Please try taking the photo again.');
        return;
      }

      failurePhase = 'compression';
      const compressedUri = await compressPhotoUri(photo.uri);
      capturedUri = compressedUri;
      console.info('[ProgressPhoto] photo captured', { stage: photoStage });
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. Please try taking the photo again.');
      }
      setLocalStagePhotos((current) => ({
        ...current,
        [photoStage]: { ownerId: captureUserId, uri: compressedUri },
      }));
      setCameraOpen(false);
      setCameraReady(false);
      setActivePhotoStage(null);

      const fileSessionId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '-');
      const fileName = `procrastination-stage-${photoStage}-${fileSessionId}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.jpg`;
      failurePhase = 'upload';
      console.info('[ProgressPhoto] upload started', { stage: photoStage });
      const upload = await uploadMoodiPhoto(
        compressedUri,
        fileName,
        captureUserId,
      );
      if (upload.error || !upload.path) {
        console.error('[ProgressPhoto] storage upload failed', {
          stage: photoStage,
          bucket: upload.errorDetails?.bucket,
          message: upload.errorDetails?.message ?? upload.error,
          status: upload.errorDetails?.status,
          statusCode: upload.errorDetails?.statusCode,
          code: upload.errorDetails?.code,
          details: upload.errorDetails?.details,
          hint: upload.errorDetails?.hint,
        });
        throw new Error(
          upload.error ??
            `The ${photoStage}% photo was not saved.`
        );
      }
      const uploadedPath = upload.path;
      if (!isOwnedPhotoPath(uploadedPath, captureUserId)) {
        throw new Error('The photo upload returned an unexpected account path.');
      }

      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      setLocalStagePhotos((current) => {
        const existing = current[photoStage];
        if (
          existing?.ownerId !== captureUserId ||
          existing.uri !== compressedUri
        ) {
          return current;
        }
        return {
          ...current,
          [photoStage]: {
            ...existing,
            storagePath: uploadedPath,
          },
        };
      });
      const photoRecord = await saveProgressPhotoReference({
        taskId,
        sessionId,
        milestone: photoStage,
        storagePath: uploadedPath,
      });
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      setLocalStagePhotos((current) => {
        const existing = current[photoStage];
        if (
          existing?.ownerId !== captureUserId ||
          existing.uri !== compressedUri
        ) {
          return current;
        }
        return {
          ...current,
          [photoStage]: {
            ...existing,
            storagePath: uploadedPath,
          },
        };
      });
      setStageUploadErrors((current) => {
        const next = { ...current };
        delete next[photoStage];
        return next;
      });
      if (photoStage === 0) {
        setBeforePhotoUri(uploadedPath);
      } else if (photoStage === 100) {
        setAfterPhotoUri(uploadedPath);
      } else {
        setStagePhotoPaths((current) => ({
          ...current,
          [String(photoStage)]: uploadedPath,
        }));
      }
      console.info('[ProgressPhoto] upload succeeded', { stage: photoStage });
      void publishMoodiEvent({
        kind: photoStage > 0 && photoStage < 100 ? 'milestone' : 'photo',
        title:
          photoStage === 0
            ? 'Before photo saved'
            : photoStage === 100
              ? 'After photo saved'
              : `${photoStage}% progress photo saved`,
        body: `A photo for ${taskName} is ready.`,
        eventKey: `photo:${photoRecord.id}`,
        taskId,
        sessionId,
        photoId: photoRecord.id,
        milestone: photoStage,
        shareWithParents: Boolean(taskId),
      }).catch((error) => {
        console.warn('[MoodiNotifications] progress-photo event failed', error);
      });
      setCameraOpen(false);
      setCameraReady(false);
    } catch (error) {
      setCameraOpen(false);
      setCameraReady(false);
      const message =
        error instanceof Error ? error.message : 'Please try taking the photo again.';
      console.error('[ProgressPhoto] photo operation failed', {
        stage: photoStage,
        phase: failurePhase,
        errorType: getErrorType(error),
        ...describeMoodiPhotoError(error),
      });
      if (capturedUri && authUserIdRef.current === captureUserId) {
        setStageUploadErrors((current) => ({
          ...current,
          [photoStage]: message,
        }));
        if (failurePhase === 'upload' && authUserIdRef.current === captureUserId) {
          void publishMoodiEvent({
            kind: 'photo',
            title: 'Photo upload needs another try',
            body: 'Your local preview is still available. Try saving the photo again.',
            eventKey: `photo-upload-failed:${sessionId}:${photoStage}:${Date.now()}`,
            taskId: taskId || null,
            sessionId,
            milestone: photoStage,
          }).catch((notificationError) => {
            console.warn('[MoodiNotifications] photo-upload-failed event failed', notificationError);
          });
        }
      }
      Alert.alert(
        capturedUri
          ? `${photoStage}% photo upload failed`
          : 'Unable to take photo',
        message
      );
    } finally {
      cameraOwnerIdRef.current = null;
      setUploadingPhotoStage(null);
      setActivePhotoStage(null);
    }
  };

  const retryPhotoUpload = async (photoStage: number) => {
    const photo = localStagePhotos[photoStage];
    const captureUserId = authUserId;
    if (
      !photo ||
      photo.ownerId !== captureUserId ||
      !captureUserId ||
      uploadingPhotoStage !== null
    ) {
      return;
    }

    photoMutationVersionRef.current += 1;
    setUploadingPhotoStage(photoStage);
    setStageUploadErrors((current) => {
      const next = { ...current };
      delete next[photoStage];
      return next;
    });
    let phase: 'upload' | 'metadata' = photo.storagePath ? 'metadata' : 'upload';
    try {
      let storagePath = photo.storagePath;
      if (!storagePath) {
        const fileSessionId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '-');
        const fileName = `procrastination-stage-${photoStage}-${fileSessionId}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.jpg`;
        console.info('[ProgressPhoto] photo retry started', {
          stage: photoStage,
        });
        const upload = await uploadMoodiPhoto(
          photo.uri,
          fileName,
          captureUserId,
        );
        if (upload.error || !upload.path) {
          console.error('[ProgressPhoto] photo retry upload failed', {
            stage: photoStage,
            ...upload.errorDetails,
          });
          throw new Error(
            upload.error ?? `The ${photoStage}% photo was not saved.`
          );
        }
        storagePath = upload.path;
        if (!isOwnedPhotoPath(storagePath, captureUserId)) {
          throw new Error('The photo upload returned an unexpected account path.');
        }
        if (authUserIdRef.current !== captureUserId) {
          throw new Error('Your account changed. The photo was not saved to this screen.');
        }
        setLocalStagePhotos((current) => {
          const existing = current[photoStage];
          return existing?.ownerId === captureUserId &&
            existing.uri === photo.uri
            ? {
                ...current,
                [photoStage]: { ...existing, storagePath },
              }
            : current;
        });
      }

      if (
        !isOwnedPhotoPath(storagePath, captureUserId) ||
        authUserIdRef.current !== captureUserId
      ) {
        throw new Error('Your account changed. Please retry from the current account.');
      }

      phase = 'metadata';
      const photoRecord = await saveProgressPhotoReference({
        taskId: taskId || null,
        sessionId,
        milestone: photoStage,
        storagePath,
      });
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      if (photoStage === 0) {
        setBeforePhotoUri(storagePath);
      } else if (photoStage === 100) {
        setAfterPhotoUri(storagePath);
      } else {
        setStagePhotoPaths((current) => ({
          ...current,
          [String(photoStage)]: storagePath,
        }));
      }
      setLocalStagePhotos((current) => {
        const existing = current[photoStage];
        return existing?.ownerId === captureUserId &&
          existing.uri === photo.uri
          ? {
              ...current,
              [photoStage]: { ...existing, storagePath },
            }
          : current;
      });
      console.info('[ProgressPhoto] photo retry succeeded', {
        stage: photoStage,
      });
      void publishMoodiEvent({
        kind: photoStage > 0 && photoStage < 100 ? 'milestone' : 'photo',
        title:
          photoStage === 0
            ? 'Before photo saved'
            : photoStage === 100
              ? 'After photo saved'
              : `${photoStage}% progress photo saved`,
        body: `A photo for ${taskName} is ready.`,
        eventKey: `photo:${photoRecord.id}`,
        taskId,
        sessionId,
        photoId: photoRecord.id,
        milestone: photoStage,
        shareWithParents: Boolean(taskId),
      }).catch((error) => {
        console.warn('[MoodiNotifications] retried photo event failed', error);
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Please try saving the photo again.';
      console.error('[ProgressPhoto] photo retry failed', {
        stage: photoStage,
        phase,
        ...describeMoodiPhotoError(error),
      });
      setStageUploadErrors((current) => ({
        ...current,
        [photoStage]: message,
      }));
      Alert.alert(`${photoStage}% photo save failed`, message);
    } finally {
      setUploadingPhotoStage(null);
    }
  };

  const completeTask = () => {
    if (!canCompleteTask || !afterPhotoPath) {
      return;
    }

    const state = useAppState.getState();
    const latestStoredSession = state.breakdownProgress[sessionId];
    const linkedTask = taskId
      ? state.tasks.find((task) => task.id === taskId)
      : state.tasks.find(
          (task) =>
            task.title.trim().toLowerCase() ===
            taskName.trim().toLowerCase()
        );

    if (!linkedTask) {
      Alert.alert(
        'Task not found',
        'Start this breakdown from a task on your mission board.'
      );
      return;
    }

    const currentProgress: BreakdownProgressWithStagePhotos = {
      taskName,
      categoryName,
      ownerId: authUserId,
      steps,
      progressPercent,
      beforePhotoUri: beforePhotoPath,
      afterPhotoUri: afterPhotoPath,
      earnedRewardPoints,
      taskCompleted,
      completionDate,
      linkedTaskId: linkedTask.id,
      stagePhotoPaths: {
        ...getStagePhotoPaths(latestStoredSession),
        ...stagePhotoPaths,
      },
    };
    saveBreakdownProgress(sessionId, currentProgress);

    if (linkedTask.requiresReview && linkedTask.assignedTo !== 'adult-1') {
      saveProgressPhoto('after', afterPhotoPath);
      setTaskPendingReview(true);
      return;
    }

    const completedAt = new Date().toISOString();
    const completed = useAppState
      .getState()
      .completeBreakdownSession(sessionId, linkedTask.id, completedAt);

    if (!completed) {
      Alert.alert(
        'Task could not be completed',
        'Check that all steps and your after photo are saved, then try again.'
      );
      return;
    }

    const savedProgress =
      useAppState.getState().breakdownProgress[sessionId];
    setEarnedRewardPoints(savedProgress.earnedRewardPoints);
    setCompletionDate(savedProgress.completionDate);
    setTaskCompleted(savedProgress.taskCompleted);
  };

  const returnToChooseTask = () => {
    router.replace({
      pathname: '/procrastination/choose-task',
      params: {
        task: taskName,
        category: categoryName,
        ...(taskId ? { taskId } : {}),
        ...(sessionId ? { sessionId } : {}),
        ...(beforePhotoPath ? { beforePhotoUri: beforePhotoPath } : {}),
      },
    });
  };

  const bounceOffset = bounce.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -13],
  });

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              onPress={returnToChooseTask}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>‹ Back</Text>
            </Pressable>
            <Text style={styles.logo}>♡ Moodi</Text>
            <View style={styles.headerSpacer} />
          </View>

          <LinearGradient
            colors={['#F6E8FF', '#E3C7FA']}
            style={styles.titleCard}
          >
            <Text style={styles.titleEyebrow}>ONE STEP AT A TIME</Text>
            <Text style={styles.title}>Break It Down</Text>
          </LinearGradient>

          <View style={styles.heroCard}>
            <Animated.Text
              style={[styles.heroSparkle, styles.heroSparkleLeft, { opacity: sparkleOpacity }]}
            >
              ✦
            </Animated.Text>
            <Animated.Text
              style={[styles.heroSparkle, styles.heroSparkleRight, { opacity: sparkleOpacity }]}
            >
              ✧
            </Animated.Text>
            <View style={styles.heroRow}>
              <Image
                source={require('../../../assets/images/procrastination/choose-task.png')}
                style={styles.moodiImage}
                resizeMode="contain"
                accessibilityLabel="Moodi"
              />
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>
                  Look how far you’ve come! Let’s clear your space one small
                  step at a time.
                </Text>
              </View>
              <Animated.Image
                source={require('../../../assets/images/procrastination/axolotl.png')}
                style={[
                  styles.mochiImage,
                  { transform: [{ translateY: bounceOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Mochi the axolotl"
              />
            </View>
          </View>

          <View style={styles.taskCard}>
            <View style={styles.taskIcon}>
              <MaterialCommunityIcons
                name="clipboard-check-outline"
                size={25}
                color="#FFD0E7"
              />
            </View>
            <View style={styles.taskTextContainer}>
              <Text style={styles.taskEyebrow}>{categoryName}</Text>
              <Text style={styles.taskName}>{taskName}</Text>
            </View>
          </View>

          <View style={styles.photoComparisonCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconWell}>
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={21}
                  color={MOODI_THEME.colors.gold}
                />
              </View>
              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>
                  {activePhotoStage !== null && activePhotoStage !== 100
                    ? `${progressStages.find(
                        (stage) => stage.percentage === activePhotoStage
                      )?.label ?? 'Progress'} Photo`
                    : 'After Photo'}
                </Text>
                <Text style={styles.sectionSubtitle}>
                  {activePhotoStage !== null && activePhotoStage !== 100
                    ? `Capture the photo for the ${activePhotoStage}% milestone.`
                    : 'Capture your desk after completing the cleaning steps.'}
                </Text>
              </View>
            </View>

            <View style={[styles.userPhotoCard, styles.afterPhotoCard]}>
              <Text style={styles.photoLabel}>
                {activePhotoStage !== null && activePhotoStage !== 100
                  ? `${activePhotoStage}% Milestone`
                  : 'After'}
              </Text>
              <View style={styles.userPhotoFrame}>
                {displayAfterPhotoUri ? (
                  <>
                    <Image
                      source={{ uri: displayAfterPhotoUri }}
                      style={styles.userPhoto}
                      resizeMode="cover"
                      accessibilityLabel="Your actual after photo"
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Expand your after photo"
                      onPress={() =>
                        setExpandedPhoto({
                          source: { uri: displayAfterPhotoUri },
                          label: 'Your after photo',
                        })
                      }
                      style={styles.expandButton}
                    >
                      <MaterialCommunityIcons
                        name="fullscreen"
                        size={21}
                        color="#FFFFFF"
                      />
                    </Pressable>
                  </>
                ) : afterPhotoPath && !photoLoadError ? (
                  <View style={styles.photoEmpty}>
                    <Text style={styles.photoEmptyText}>
                      Loading your saved after photo…
                    </Text>
                  </View>
                ) : (
                  <View style={styles.photoEmpty}>
                    <MaterialCommunityIcons
                      name="image-plus-outline"
                      size={30}
                      color="#C8B2DB"
                    />
                    <Text style={styles.photoEmptyText}>
                      {photoLoadError
                        ? 'Your saved photo could not be loaded. Retake it to continue.'
                        : 'Your after photo will appear here'}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.photoNote}>
                {activePhotoStage !== null && activePhotoStage !== 100
                  ? `The ${activePhotoStage}% photo will appear in its progress card.`
                  : afterPhotoNote}
              </Text>
              {!cameraOpen && !taskCompleted && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isUploadingPhoto }}
                  disabled={isUploadingPhoto}
                  onPress={openAfterCamera}
                  style={({ pressed }) => [
                    styles.afterPhotoButton,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      displayAfterPhotoUri
                        ? 'camera-retake-outline'
                        : 'camera'
                    }
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.afterPhotoButtonText}>
                    {uploadingPhotoStage === 100
                      ? 'Saving Photo…'
                      : displayAfterPhotoUri
                        ? 'Retake After Photo'
                        : 'Take After Photo'}
                  </Text>
                </Pressable>
              )}
            </View>

          </View>

          <View style={[styles.mainGrid, wideLayout && styles.mainGridWide]}>
            <View style={[styles.checklistCard, wideLayout && styles.checklistWide]}>
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconWell}>
                  <MaterialCommunityIcons
                    name="format-list-checks"
                    size={21}
                    color={MOODI_THEME.colors.gold}
                  />
                </View>
                <View style={styles.sectionHeadingText}>
                  <Text style={styles.sectionTitle}>Cleaning Checklist</Text>
                  <Text style={styles.sectionSubtitle}>
                    Check off each small step when it’s done.
                  </Text>
                </View>
              </View>

              {steps.map((step) => (
                <Pressable
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{
                    checked: step.complete,
                    disabled: taskCompleted,
                  }}
                  disabled={taskCompleted}
                  onPress={() => toggleStep(step.id)}
                  style={[
                    styles.stepCard,
                    step.complete && styles.stepCardComplete,
                  ]}
                >
                  <View
                    style={[
                      styles.stepIconWell,
                      step.complete && styles.stepIconWellComplete,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={
                        step.icon as React.ComponentProps<
                          typeof MaterialCommunityIcons
                        >['name']
                      }
                      size={22}
                      color={step.complete ? '#28754E' : '#9A65C0'}
                    />
                  </View>
                  <View style={styles.stepDescription}>
                    <Text
                      style={[
                        styles.stepTitle,
                        step.complete && styles.stepTitleComplete,
                      ]}
                    >
                      {step.label}
                    </Text>
                    <Text
                      style={[
                        styles.stepDetail,
                        step.complete && styles.stepDetailComplete,
                      ]}
                    >
                      {step.description}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      step.complete && styles.checkboxComplete,
                    ]}
                  >
                    {step.complete && (
                      <MaterialCommunityIcons
                        name="check"
                        size={17}
                        color="#FFFFFF"
                      />
                    )}
                  </View>
                </Pressable>
              ))}
            </View>

            <View style={[styles.progressColumn, wideLayout && styles.progressWide]}>
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.sectionTitle}>Your Progress</Text>
                  <Text style={styles.progressPercent}>{progressPercent}%</Text>
                </View>
                <Text style={styles.progressCount}>
                  {completedCount} of {steps.length} steps complete
                </Text>
                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{
                    min: 0,
                    max: 100,
                    now: progressPercent,
                  }}
                  style={styles.progressTrack}
                >
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>

                <View style={styles.rewardRow}>
                  <View style={styles.rewardIconWell}>
                    <MaterialCommunityIcons
                      name="gift-outline"
                      size={22}
                      color={MOODI_THEME.colors.gold}
                    />
                  </View>
                  <View style={styles.rewardDescription}>
                    <Text style={styles.rewardTitle}>Task reward</Text>
                    <Text style={styles.rewardText}>
                      {earnedRewardPoints} Mochi treat
                      {earnedRewardPoints === 1 ? '' : 's'} earned
                    </Text>
                  </View>
                </View>
                <Text style={styles.walletText}>
                  Treats in Mochi’s pouch: {treatsBalance}
                </Text>
                {treatsBalance > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => feedPet(1, 'PET_FED_SNACKS')}
                    style={({ pressed }) => [
                      styles.feedButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="food-apple-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.feedButtonText}>Give Mochi a snack</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.mochiMessageCard}>
                <View style={styles.mochiImageWrap}>
                  <Animated.Image
                    source={require('../../../assets/images/procrastination/axolotl.png')}
                    style={[
                      styles.mochiRewardImage,
                      { transform: [{ translateY: bounceOffset }] },
                    ]}
                    resizeMode="contain"
                    accessibilityLabel="Mochi celebrates each completed step"
                  />
                  <Animated.Text
                    style={[
                      styles.rewardSparkle,
                      styles.rewardSparkleLeft,
                      { opacity: sparkleOpacity },
                    ]}
                  >
                    ✦
                  </Animated.Text>
                  <Animated.Text
                    style={[
                      styles.rewardSparkle,
                      styles.rewardSparkleRight,
                      { opacity: sparkleOpacity },
                    ]}
                  >
                    ✧
                  </Animated.Text>
                </View>
                <Text style={styles.mochiMessage}>{encouragement}</Text>
              </View>
            </View>
          </View>

          {progressPercent === 100 && (
            <View style={styles.stepsCompleteBanner}>
              <Text style={styles.stepsCompleteText}>
                ✨ Your cleaning steps are complete! ✨
              </Text>
              {!taskCompleted && (
                <Text style={styles.stepsCompleteHint}>
                  Take an after photo to finish and collect your reward.
                </Text>
              )}
            </View>
          )}

          <View style={styles.previewCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconWell}>
                <MaterialCommunityIcons
                  name="image-multiple-outline"
                  size={21}
                  color={MOODI_THEME.colors.gold}
                />
              </View>
              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>Cleaning Progress Preview</Text>
                <Text style={styles.sectionSubtitle}>
                  Before, milestone, and after photos captured for this task.
                </Text>
              </View>
            </View>

            <View style={styles.stageGrid}>
              {progressStages.map((stage) => {
                const isCurrentStage = stage.percentage === progressPercent;
                const milestonePath = milestonePhotoPaths.find(
                  (photo) => photo.percentage === stage.percentage
                )?.path ?? null;
                const resolvedMilestonePhoto =
                  resolvedMilestonePhotos[String(stage.percentage)];
                const localStagePhoto =
                  localStagePhotos[stage.percentage]?.ownerId === authUserId
                    ? localStagePhotos[stage.percentage]
                    : null;
                const stagePhotoPath =
                  stage.percentage === 0
                    ? beforePhotoPath
                    : stage.percentage === 100
                      ? afterPhotoPath
                      : milestonePath;
                const stagePhotoUri =
                  stage.percentage === 0
                    ? displayBeforePhotoUri
                    : stage.percentage === 100
                      ? displayAfterPhotoUri
                      : localStagePhoto?.uri ??
                        (milestonePath &&
                        resolvedMilestonePhoto?.path === milestonePath &&
                        resolvedMilestonePhoto.ownerId === authUserId
                          ? resolvedMilestonePhoto.uri
                          : null);
                const stageUploadError = stageUploadErrors[stage.percentage];
                const isStageUploading =
                  uploadingPhotoStage === stage.percentage;
                const stagePhotoError =
                  stage.percentage === 0
                    ? Boolean(beforePhotoLoadError)
                    : stage.percentage === 100
                      ? Boolean(photoLoadError)
                      : Boolean(
                          milestonePath &&
                            resolvedMilestonePhoto?.path === milestonePath &&
                            !resolvedMilestonePhoto.uri
                        );
                const stagePhotoStatus = stageUploadError
                  ? 'Local preview — upload failed'
                  : isStageUploading
                    ? 'Saving photo…'
                    : stagePhotoUri
                      ? 'Actual photo for this task'
                      : stagePhotoPath
                        ? stagePhotoError
                          ? 'Saved photo unavailable'
                          : 'Loading saved photo…'
                        : 'No photo captured';
                const photoLabel = stagePhotoUri
                  ? `${stage.label} photo for ${taskName}`
                  : stagePhotoStatus;
                return (
                  <View
                    key={stage.percentage}
                    style={[
                      styles.stageCard,
                      wideLayout && styles.stageCardWide,
                      isCurrentStage && styles.stageCardCurrent,
                    ]}
                  >
                    <View style={styles.stageTitleRow}>
                      <Text style={styles.stagePercent}>{stage.percentage}%</Text>
                      {isCurrentStage && (
                        <View style={styles.currentStageBadge}>
                          <Text style={styles.currentStageText}>Current</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.stageLabel}>{stage.label}</Text>
                    <View style={styles.stageImageFrame}>
                      {stagePhotoUri ? (
                        <>
                          <Image
                            source={{ uri: stagePhotoUri }}
                            style={styles.stageImage}
                            resizeMode="cover"
                            accessibilityLabel={photoLabel}
                          />
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Expand ${stage.label} photo`}
                            onPress={() =>
                              setExpandedPhoto({
                                source: { uri: stagePhotoUri },
                                label: photoLabel,
                              })
                            }
                            style={styles.expandButton}
                          >
                            <MaterialCommunityIcons
                              name="fullscreen"
                              size={18}
                              color="#FFFFFF"
                            />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Retake ${stage.label} photo`}
                            accessibilityState={{
                              disabled: isUploadingPhoto || cameraOpen,
                            }}
                            disabled={isUploadingPhoto || cameraOpen}
                            onPress={() =>
                              openStageCamera(stage.percentage)
                            }
                            style={styles.stageMilestoneRetake}
                          >
                            <MaterialCommunityIcons
                              name="camera-retake-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                          </Pressable>
                        </>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Capture ${stage.label} photo`}
                          accessibilityState={{
                            disabled: isUploadingPhoto || cameraOpen,
                          }}
                          disabled={isUploadingPhoto || cameraOpen}
                          onPress={() =>
                            openStageCamera(stage.percentage)
                          }
                          style={styles.stagePhotoPlaceholder}
                        >
                          <MaterialCommunityIcons
                            name="camera-plus-outline"
                            size={23}
                            color={MOODI_THEME.colors.gold}
                          />
                          <Text style={styles.stagePhotoPlaceholderText}>
                            {isStageUploading
                              ? 'Saving photo…'
                              : stageUploadError
                                ? 'Upload failed. Tap to retake.'
                                : stagePhotoPath
                                  ? 'Saved photo unavailable. Tap to retake.'
                                  : 'No photo captured. Tap to capture.'}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    <Text style={styles.stageDisclaimer}>
                      {stagePhotoStatus}
                    </Text>
                    {stageUploadError && localStagePhoto && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Retry saving the ${stage.percentage}% photo`}
                        accessibilityState={{ disabled: isUploadingPhoto }}
                        disabled={isUploadingPhoto}
                        onPress={() =>
                          void retryPhotoUpload(stage.percentage)
                        }
                        style={({ pressed }) => [
                          styles.stageRetryButton,
                          pressed && styles.stageRetryButtonPressed,
                        ]}
                      >
                        <Text style={styles.stageRetryButtonText}>
                          {isStageUploading ? 'Retrying…' : 'Retry upload'}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          {taskCompleted && (
            <View style={styles.completionCard}>
              <Text style={styles.completionSparkle}>✦  ✧  ✦</Text>
              <Text style={styles.completionMessage}>
                You did it! Small steps make big changes.
              </Text>
              <Text style={styles.completionDetails}>
                Mochi earned {earnedRewardPoints} treat
                {earnedRewardPoints === 1 ? '' : 's'} for {taskName}.
              </Text>
              {completionDate && (
                <Text style={styles.completionDate}>
                  Completed {new Date(completionDate).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canCompleteTask }}
            disabled={!canCompleteTask}
            onPress={completeTask}
            style={({ pressed }) => [
              styles.completeButton,
              !canCompleteTask && styles.completeButtonDisabled,
              pressed && canCompleteTask && styles.buttonPressed,
            ]}
          >
            <MaterialCommunityIcons
              name={
                taskCompleted
                  ? 'check-circle'
                  : taskPendingReview
                    ? 'clock-outline'
                    : 'trophy-outline'
              }
              size={21}
              color={
                taskCompleted || taskPendingReview
                  ? '#1C6A46'
                  : MOODI_THEME.colors.goldText
              }
            />
            <Text
              style={[
                styles.completeButtonText,
                (taskCompleted || taskPendingReview) &&
                  styles.completeButtonTextDone,
              ]}
            >
              {taskCompleted
                ? 'Task Complete'
                : taskPendingReview
                  ? 'Awaiting Adult Review'
                  : 'Complete Task'}
            </Text>
          </Pressable>
          {!taskCompleted && !taskPendingReview && (
            <Text style={styles.completeHint}>
              Finish all five steps and take your after photo to complete.
            </Text>
          )}

        </View>
      </ScrollView>

      <Modal
        visible={cameraOpen}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => handleCameraButtonPress('Cancel')}
        onShow={() =>
          console.info('[ProgressPhoto] camera modal visible', {
            stage: activePhotoStage,
          })
        }
      >
        <View style={styles.cameraModal}>
          <View style={styles.cameraModalHeader}>
            <Text style={styles.cameraModalTitle}>
              {activePhotoStage === null
                ? 'Progress photo'
                : `${activePhotoStage}% — ${
                    progressStages.find(
                      (stage) => stage.percentage === activePhotoStage
                    )?.label ?? 'Progress photo'
                  }`}
            </Text>
            <Text style={styles.cameraModalSubtitle}>
              Take a separate photo for this task milestone.
            </Text>
          </View>
          {cameraOpen && (
            <CameraView
              ref={cameraRef}
              style={styles.cameraModalPreview}
              facing="back"
              onCameraReady={() => {
                setCameraReady(true);
                console.info('[ProgressPhoto] camera preview ready', {
                  stage: activePhotoStage,
                });
              }}
              onMountError={(error) => {
                console.error('[ProgressPhoto] camera mount failed', {
                  stage: activePhotoStage,
                  errorType: getErrorType(error),
                });
                setCameraOpen(false);
                setCameraReady(false);
                setActivePhotoStage(null);
                cameraOwnerIdRef.current = null;
                Alert.alert('Camera unavailable', error.message);
              }}
            />
          )}
          <View style={styles.cameraActions}>
            {(['Snap Photo', 'Cancel'] as const).map((button) => (
              <Pressable
                key={button}
                accessibilityRole="button"
                accessibilityLabel={
                  button === 'Snap Photo'
                    ? 'Capture this milestone photo'
                    : 'Cancel photo capture'
                }
                accessibilityState={{
                  disabled:
                    isUploadingPhoto ||
                    (button === 'Snap Photo' && !cameraReady),
                }}
                disabled={
                  isUploadingPhoto ||
                  (button === 'Snap Photo' && !cameraReady)
                }
                onPress={() => handleCameraButtonPress(button)}
                style={[
                  styles.cameraActionButton,
                  button === 'Snap Photo' && styles.snapButton,
                ]}
              >
                <Text
                  style={[
                    styles.cameraActionText,
                    button === 'Snap Photo' && styles.snapButtonText,
                  ]}
                >
                  {button === 'Snap Photo'
                    ? isUploadingPhoto
                      ? 'Saving Photo…'
                      : cameraReady
                        ? '⌾  Snap Photo'
                        : 'Starting camera…'
                    : button}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <BottomNav activeTab="progress" />

      {expandedPhoto && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={expandedPhoto.source}
            style={styles.fullscreenImage}
            resizeMode="contain"
            accessibilityLabel={expandedPhoto.label}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close full-screen photo"
            onPress={() => setExpandedPhoto(null)}
            style={styles.fullscreenClose}
          >
            <MaterialCommunityIcons
              name="close"
              size={22}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  content: {
    width: '100%',
    maxWidth: 1120,
  },
  topBar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    minWidth: 70,
    minHeight: 38,
    justifyContent: 'center',
  },
  backButtonText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  logo: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  headerSpacer: {
    width: 70,
  },
  titleCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 650,
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.82)',
    shadowColor: '#e7b6ff',
    shadowOpacity: 0.38,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  titleEyebrow: {
    color: '#82549D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    color: '#401052',
    fontSize: 29,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#c69aff',
    shadowOpacity: 0.2,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  heroRow: {
    minHeight: 158,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moodiImage: {
    width: '25%',
    height: 150,
  },
  speechBubble: {
    flex: 1,
    minHeight: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 15,
    marginHorizontal: 5,
    backgroundColor: '#F6E9FF',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#D6B2F2',
    shadowColor: '#E8B7FF',
    shadowOpacity: 0.22,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 2 },
  },
  speechText: {
    color: '#501B70',
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  mochiImage: {
    width: '20%',
    height: 105,
  },
  heroSparkle: {
    position: 'absolute',
    zIndex: 2,
    color: MOODI_THEME.colors.gold,
    fontSize: 20,
  },
  heroSparkleLeft: {
    left: '24%',
    top: 10,
  },
  heroSparkleRight: {
    right: '22%',
    bottom: 8,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 14,
    borderRadius: 20,
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  taskIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 157, 206, 0.15)',
    marginRight: 12,
  },
  taskTextContainer: {
    flex: 1,
  },
  taskEyebrow: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  taskName: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 2,
  },
  photoComparisonCard: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 24,
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    shadowColor: '#b777ff',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionIconWell: {
    width: 39,
    height: 39,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(201, 167, 255, 0.14)',
    marginRight: 10,
  },
  sectionHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 19,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  userPhotoCard: {
    flex: 1,
    minWidth: 0,
    marginBottom: 14,
  },
  afterPhotoCard: {
    flex: 0,
    width: '100%',
  },
  photoLabel: {
    color: '#F6E9FF',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 7,
  },
  userPhotoFrame: {
    height: 205,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#291844',
    borderWidth: 1,
    borderColor: 'rgba(216, 185, 255, 0.55)',
  },
  userPhoto: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  photoEmptyText: {
    color: '#D5C2E5',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 7,
  },
  photoNote: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  expandButton: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31, 12, 49, 0.82)',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  stageMilestoneRetake: {
    position: 'absolute',
    top: 9,
    left: 9,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31, 12, 49, 0.82)',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  afterPhotoButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#A936C6',
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#E6B9FF',
    paddingHorizontal: 13,
    marginTop: 9,
  },
  afterPhotoButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  cameraModal: {
    flex: 1,
    backgroundColor: '#1E0E2E',
  },
  cameraModalHeader: {
    paddingTop: Platform.OS === 'ios' ? 48 : 22,
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: '#2A1643',
    borderBottomWidth: 1,
    borderBottomColor: MOODI_THEME.colors.gold,
  },
  cameraModalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  cameraModalSubtitle: {
    color: '#E7D7F3',
    fontSize: 12,
    marginTop: 4,
  },
  cameraModalPreview: {
    flex: 1,
    width: '100%',
  },
  cameraActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 30 : 16,
    backgroundColor: '#2A1643',
  },
  cameraActionButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1E4FF',
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#D7B4FF',
    marginHorizontal: 4,
  },
  snapButton: {
    backgroundColor: MOODI_THEME.colors.gold,
    borderColor: '#FFF1A2',
  },
  cameraActionText: {
    color: '#321143',
    fontSize: 14,
    fontWeight: '900',
  },
  snapButtonText: {
    color: MOODI_THEME.colors.goldText,
  },
  mainGrid: {
    flexDirection: 'column',
  },
  mainGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checklistCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 15,
    marginBottom: 15,
  },
  checklistWide: {
    flex: 1.25,
    marginRight: 14,
  },
  stepCard: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2E6FA',
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#D4B5E5',
    paddingVertical: 10,
    paddingHorizontal: 11,
    marginBottom: 9,
  },
  stepCardComplete: {
    backgroundColor: '#D8F3E3',
    borderColor: '#82C9A1',
  },
  stepIconWell: {
    width: 41,
    height: 41,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(170, 114, 204, 0.13)',
    marginRight: 10,
  },
  stepIconWellComplete: {
    backgroundColor: 'rgba(47, 134, 87, 0.13)',
  },
  stepDescription: {
    flex: 1,
    minWidth: 0,
  },
  stepTitle: {
    color: '#44135D',
    fontSize: 14,
    fontWeight: '900',
  },
  stepTitleComplete: {
    color: '#245B3E',
  },
  stepDetail: {
    color: '#70527E',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  stepDetailComplete: {
    color: '#416A54',
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#A87BC2',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  checkboxComplete: {
    backgroundColor: '#32915D',
    borderColor: '#32915D',
  },
  progressColumn: {
    flex: 1,
  },
  progressWide: {
    flex: 0.9,
  },
  progressCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressPercent: {
    color: MOODI_THEME.colors.gold,
    fontSize: 25,
    fontWeight: '900',
  },
  progressCount: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  progressTrack: {
    height: 16,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(216,184,231,0.62)',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: MOODI_THEME.colors.gold,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  rewardIconWell: {
    width: 39,
    height: 39,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 211, 61, 0.14)',
    marginRight: 10,
  },
  rewardDescription: {
    flex: 1,
  },
  rewardTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  rewardText: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  walletText: {
    color: '#EBDDF7',
    fontSize: 12,
    marginTop: 12,
  },
  feedButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#A936C6',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E6B9FF',
    marginTop: 10,
  },
  feedButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  mochiMessageCard: {
    minHeight: 118,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6E9FF',
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: '#D7B5F1',
    padding: 12,
    marginBottom: 14,
  },
  mochiImageWrap: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  mochiRewardImage: {
    width: 78,
    height: 74,
  },
  rewardSparkle: {
    position: 'absolute',
    color: '#C57B1A',
    fontSize: 17,
  },
  rewardSparkleLeft: {
    left: -1,
    top: 4,
  },
  rewardSparkleRight: {
    right: -1,
    bottom: 5,
  },
  mochiMessage: {
    flex: 1,
    color: '#54146B',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  stepsCompleteBanner: {
    alignItems: 'center',
    padding: 14,
    marginBottom: 15,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 211, 61, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 211, 61, 0.6)',
  },
  stepsCompleteText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  stepsCompleteHint: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  previewCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 15,
    marginBottom: 16,
  },
  stageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  stageCard: {
    width: '48.5%',
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(201,167,255,0.25)',
    padding: 9,
    marginBottom: 10,
  },
  stageCardWide: {
    width: '31.8%',
  },
  stageCardCurrent: {
    borderColor: MOODI_THEME.colors.gold,
    borderWidth: 1.5,
    shadowColor: MOODI_THEME.colors.gold,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  stagePercent: {
    color: MOODI_THEME.colors.gold,
    fontSize: 15,
    fontWeight: '900',
  },
  currentStageBadge: {
    backgroundColor: 'rgba(255,211,61,0.17)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  currentStageText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 9,
    fontWeight: '800',
  },
  stageLabel: {
    minHeight: 32,
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    marginBottom: 7,
  },
  stageImageFrame: {
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#2A193F',
  },
  stageImage: {
    width: '100%',
    height: '100%',
  },
  stagePhotoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#2A193F',
  },
  stagePhotoPlaceholderText: {
    color: '#D5C2E5',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 5,
  },
  stageDisclaimer: {
    color: '#D9C6E9',
    fontSize: 9,
    marginTop: 5,
  },
  stageRetryButton: {
    alignSelf: 'flex-start',
    minHeight: 34,
    marginTop: 7,
    paddingHorizontal: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4d2d78',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  stageRetryButtonPressed: {
    opacity: 0.84,
  },
  stageRetryButtonText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 11,
    fontWeight: '700',
  },
  completionCard: {
    alignItems: 'center',
    padding: 17,
    marginBottom: 13,
    borderRadius: 22,
    backgroundColor: '#E2F6E9',
    borderWidth: 2,
    borderColor: '#8DD5A7',
    shadowColor: '#8DD5A7',
    shadowOpacity: 0.32,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  completionSparkle: {
    color: '#B27615',
    fontSize: 20,
    fontWeight: '900',
  },
  completionMessage: {
    color: '#225A3C',
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
  },
  completionDetails: {
    color: '#3D7657',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
  },
  completionDate: {
    color: '#527663',
    fontSize: 11,
    marginTop: 4,
  },
  completeButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FFF1A2',
    marginBottom: 5,
    shadowColor: '#FFD33D',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  completeButtonDisabled: {
    backgroundColor: '#756986',
    borderColor: '#A99AB5',
    shadowOpacity: 0,
    elevation: 0,
  },
  completeButtonText: {
    color: MOODI_THEME.colors.goldText,
    fontSize: 16,
    fontWeight: '900',
    marginLeft: 8,
  },
  completeButtonTextDone: {
    color: '#1C6A46',
  },
  completeHint: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 13,
  },
  buttonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  fullscreenPhoto: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    backgroundColor: 'rgba(12, 5, 24, 0.98)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  fullscreenImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenClose: {
    position: 'absolute',
    top: 20,
    right: 18,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
});
