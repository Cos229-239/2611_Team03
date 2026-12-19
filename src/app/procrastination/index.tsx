import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Alert,
  Easing,
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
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
import NotificationBell from '@/components/notifications/NotificationBell';
import { MOODI_THEME } from '../../theme/moodiTheme';
import {
  BreakdownProgress,
  BreakdownStep,
  useAppState,
} from '../../moodiBrain/useAppState';
import { compressPhotoUri } from '../../moodiBrain/compressPhoto';
// Pulled in Deijon's snack sprite so the reward icons stay uniform across our screens
const SNACK_ITEM_IMG = require('../../../assets/images/pet-oasis/hud/snack-item.png');

const defaultTask = 'Clean My Desk';
const defaultCategory = 'Home / Cleaning';
function isOwnedPhotoPath(
  path: string | null,
  userId: string | null
): path is string {
  return Boolean(userId && path?.startsWith(`${userId}/`));
}

type BreakdownProgressWithStagePhotos = BreakdownProgress & {
  stagePhotoPaths?: Record<string, string>;
};

const deskReferencePhoto = {
  uri: 'https://images.unsplash.com/photo-1566699270403-3f7e3f340664?auto=format&fit=crop&w=1400&q=85',
};
const stepsByCategory: Record<string, string[]> = {
  'School / Homework': [
    'Open the assignment or study notes',
    'Work on one small section',
    'Review what you finished',
  ],
  'Work Tasks': [
    'Choose one work priority',
    'Start the first small action',
    'Check off what is done',
  ],
  'Home / Cleaning': [
    'Clear the clutter',
    'Put items in place',
    'Create a clean space',
  ],
  'Self-Care': [
    'Choose one thing you need',
    'Take one gentle action',
    'Pause and check in with yourself',
  ],
  'Organize My Space': [
    'Pick one small area',
    'Sort a few items',
    'Put items where they belong',
  ],
  'Finish a Project': [
    'Choose the next small milestone',
    'Gather what you need',
    'Work on it for ten minutes',
  ],
  'Routines & Habits': [
    'Choose a tiny version of the habit',
    'Pick a time to start',
    'Try it once today',
  ],
  'Other / Custom': [
    'Choose the first small action',
    'Work on it for five minutes',
    'Check in and adjust if needed',
  ],
};

function createSteps(category: string, task: string): BreakdownStep[] {
  const taskSteps =
    task === defaultTask
      ? ['Clear the clutter', 'Put items in place', 'Create a clean space']
      : stepsByCategory[category] ?? stepsByCategory[defaultCategory];

  return taskSteps.map((label, index) => ({
    id: `step-${index + 1}`,
    label,
    description: label,
    icon: 'checkbox-marked-circle-outline',
    complete: false,
  }));
}

function getEncouragement(task: string, category: string) {
  const categoryMessages: Record<string, string> = {
    'School / Homework': 'You can start with one small piece of your schoolwork.',
    'Work Tasks': 'One work priority at a time is enough to get moving.',
    'Home / Cleaning': 'A few items at a time can make your space feel better.',
    'Self-Care': 'Taking care of you counts. Start gently.',
    'Organize My Space': 'Choose one little area and make it your starting point.',
    'Finish a Project': 'You do not need the whole plan—just the next small step.',
    'Routines & Habits': 'A tiny repeatable step is a great place to begin.',
    'Other / Custom': 'Your task matters. Start with the easiest next step.',
  };

  return `${task}: ${categoryMessages[category] ?? categoryMessages[defaultCategory]}`;
}

export default function ProcrastinationScreen() {
  const { user } = useAuth();
  const authenticatedUserId = user?.id ?? null;
  const params = useLocalSearchParams<{
    task?: string | string[];
    category?: string | string[];
    sessionId?: string | string[];
    taskId?: string | string[];
    beforePhotoUri?: string | string[];
  }>();
  const [generatedSessionId] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const activeSessionId = useAppState((state) => state.activeBreakdownSessionId);
  const taskName =
    typeof params.task === 'string' && params.task.trim()
      ? params.task.trim()
      : defaultTask;
  const categoryName =
    typeof params.category === 'string' && params.category.trim()
      ? params.category.trim()
      : defaultCategory;
  const taskId =
    typeof params.taskId === 'string' ? params.taskId : '';
  const routeSessionId =
    typeof params.sessionId === 'string' && params.sessionId
      ? params.sessionId
      : null;
  const preferredSessionId = routeSessionId ?? activeSessionId;
  const routeSession = useAppState((state) =>
    preferredSessionId
      ? state.breakdownProgress[preferredSessionId]
      : undefined
  );
  const routeSessionMatchesTask = routeSession
    ? (!routeSession.ownerId ||
        routeSession.ownerId === authenticatedUserId) &&
      (routeSession.linkedTaskId && taskId
      ? routeSession.linkedTaskId === taskId
      : routeSession.taskName.trim().toLowerCase() ===
          taskName.trim().toLowerCase() &&
        routeSession.categoryName.trim().toLowerCase() ===
          categoryName.trim().toLowerCase())
    : true;
  const sessionId =
    preferredSessionId
      ? routeSessionMatchesTask
        ? preferredSessionId
        : `${preferredSessionId}:task:${
            taskId || `${categoryName}:${taskName}`.trim().toLowerCase()
          }`
      : generatedSessionId;
  const initialBeforePhotoUri =
    routeSessionMatchesTask && typeof params.beforePhotoUri === 'string'
      ? params.beforePhotoUri
      : null;
  return (
    <ProcrastinationContent
      key={`${categoryName}:${taskName}:${sessionId}:${taskId}`}
      taskName={taskName}
      categoryName={categoryName}
      sessionId={sessionId}
      taskId={taskId}
      initialBeforePhotoUri={initialBeforePhotoUri}
    />
  );
}

function ProcrastinationContent({
  taskName,
  categoryName,
  sessionId,
  taskId,
  initialBeforePhotoUri,
}: {
  taskName: string;
  categoryName: string;
  sessionId: string;
  taskId: string;
  initialBeforePhotoUri: string | null;
}) {
  const { user, loading: authLoading } = useAuth();
  const authUserId = user?.id ?? null;
  const authUserIdRef = useRef(authUserId);
  authUserIdRef.current = authUserId;
  const storedSession = useAppState((state) =>
    sessionId ? state.breakdownProgress[sessionId] : undefined
  );
  const inheritedBeforePhotoUri = useAppState((state) => {
    const activeSessionId = state.activeBreakdownSessionId;
    const activeSession = activeSessionId
      ? state.breakdownProgress[activeSessionId]
      : undefined;
    return [activeSession, ...Object.values(state.breakdownProgress)].find(
      (candidate) => {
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
      }
    )?.beforePhotoUri ?? null;
  });
  const saveBreakdownProgress = useAppState(
    (state) => state.saveBreakdownProgress
  );
  const setActiveBreakDownTask = useAppState(
    (state) => state.setActiveBreakDownTask
  );
  const [steps, setSteps] = useState<BreakdownStep[]>(
    () => storedSession?.steps ?? createSteps(categoryName, taskName)
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [beforePhotoUri, setBeforePhotoUri] = useState<string | null>(
    () =>
      storedSession?.beforePhotoUri ??
      initialBeforePhotoUri ??
      inheritedBeforePhotoUri
  );
  const [resolvedBeforePhoto, setResolvedBeforePhoto] = useState<{
    path: string;
    ownerId: string;
    uri: string;
  } | null>(null);
  const [localBeforePhoto, setLocalBeforePhoto] = useState<{
    ownerId: string;
    uri: string;
    storagePath?: string;
  } | null>(null);
  const [photoLoadError, setPhotoLoadError] = useState<string | null>(null);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [uploadingBeforePhoto, setUploadingBeforePhoto] = useState(false);
  const [photoExpanded, setPhotoExpanded] = useState(false);
  const [referencePhotoExpanded, setReferencePhotoExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const cameraOwnerIdRef = useRef<string | null>(null);
  const beforePhotoMutationVersionRef = useRef(0);
  const localStepChangesRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [reduceMotion, setReduceMotion] = useState(false);
  const heroFloat = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const wideLayout = width >= 820;
  const beforePhotoPath = isOwnedPhotoPath(beforePhotoUri, authUserId)
    ? beforePhotoUri
    : null;
  const resolvedBeforePhotoUri =
    beforePhotoPath &&
    resolvedBeforePhoto?.path === beforePhotoPath &&
    resolvedBeforePhoto.ownerId === authUserId
      ? resolvedBeforePhoto.uri
      : null;
  const displayBeforePhotoUri =
    localBeforePhoto && localBeforePhoto.ownerId === authUserId
      ? localBeforePhoto.uri
      : resolvedBeforePhotoUri;
  const clutterPhotoCaption = photoUploadError
    ? 'Local photo preview — upload failed'
    : uploadingBeforePhoto
      ? 'Saving your before photo…'
      : displayBeforePhotoUri
        ? 'Your before photo'
        : beforePhotoPath
          ? 'Saved photo unavailable'
          : 'Reference image — not your photo';

  useEffect(() => {
    setCameraOpen(false);
    setCameraReady(false);
    cameraOwnerIdRef.current = null;
    setPhotoUploadError(null);
    setLocalBeforePhoto((current) =>
      current && current.ownerId !== authUserId ? null : current
    );
  }, [authUserId]);

  useEffect(() => {
    if (isOwnedPhotoPath(beforePhotoUri, authUserId)) return;
    const fallbackPhoto = [initialBeforePhotoUri, inheritedBeforePhotoUri].find(
      (path) => isOwnedPhotoPath(path, authUserId)
    );
    if (fallbackPhoto) setBeforePhotoUri(fallbackPhoto);
  }, [
    authUserId,
    beforePhotoUri,
    initialBeforePhotoUri,
    inheritedBeforePhotoUri,
  ]);

  useEffect(() => {
    const savedBeforePhoto = storedSession?.beforePhotoUri ?? null;
    if (
      isOwnedPhotoPath(savedBeforePhoto, authUserId) &&
      savedBeforePhoto !== beforePhotoUri
    ) {
      setBeforePhotoUri(savedBeforePhoto);
    }
  }, [authUserId, storedSession?.beforePhotoUri]);

  useEffect(() => {
    let active = true;
    const mutationVersion = beforePhotoMutationVersionRef.current;
    if (!authUserId) {
      return () => {
        active = false;
      };
    }

    const restoreBeforePhoto = async () => {
      try {
        const photos = await listProgressPhotoReferences(sessionId, taskId || null);
        const photo = photos.find((item) => item.milestone === 0);
        if (
          photo &&
          active &&
          authUserIdRef.current === authUserId &&
          mutationVersion === beforePhotoMutationVersionRef.current &&
          isOwnedPhotoPath(photo.storage_path, authUserId)
        ) {
          setBeforePhotoUri(photo.storage_path);
        }
      } catch (error) {
        if (active && authUserIdRef.current === authUserId) {
          console.warn('[ProgressPhoto] before photo reference could not be restored', {
            errorType: error instanceof Error ? error.name : 'UnknownError',
          });
        }
      }
    };

    void restoreBeforePhoto();
    return () => {
      active = false;
    };
  }, [authUserId, sessionId, taskId]);

  useEffect(() => {
    if (
      !localStepChangesRef.current &&
      storedSession?.steps &&
      storedSession.steps !== steps
    ) {
      setSteps(storedSession.steps);
    }
  }, [steps, storedSession?.steps]);

  useEffect(() => {
    let active = true;
    setResolvedBeforePhoto(null);
    setPhotoLoadError(null);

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

        if (
          active &&
          authUserIdRef.current === authUserId
        ) {
          setResolvedBeforePhoto({
            path: beforePhotoPath,
            ownerId: authUserId,
            uri: url,
          });
          setLocalBeforePhoto((current) =>
            current?.ownerId === authUserId &&
            current.storagePath === beforePhotoPath
              ? null
              : current
          );
        }
      } catch (error) {
        if (active && authUserIdRef.current === authUserId) {
          const message =
            error instanceof Error ? error.message : 'Unable to load photo.';
          setPhotoLoadError(message);
          console.error('[ProgressPhoto] before signed URL resolution failed', {
            stage: 0,
            errorType: error instanceof Error ? error.name : 'UnknownError',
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
    let isMounted = true;
    const motionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (isMounted) {
          setReduceMotion(enabled);
        }
      },
      (error) => {
        console.warn('Unable to read the reduced-motion preference.', error);
      }
    );

    return () => {
      isMounted = false;
      motionSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      heroFloat.stopAnimation();
      heroFloat.setValue(0);
      return;
    }

    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(heroFloat, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    floatAnimation.start();

    return () => floatAnimation.stop();
  }, [heroFloat, reduceMotion]);

  const heroIllustrationOffset = heroFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const completedCount = steps.filter((step) => step.complete).length;
  const totalCount = steps.length;
  const progressPercent =
    totalCount === 0 ? 0 : (completedCount / totalCount) * 100;
  const encouragement = getEncouragement(taskName, categoryName);

  useEffect(() => {
    setActiveBreakDownTask(taskName);
  }, [setActiveBreakDownTask, taskName]);

  useEffect(() => {
    if (!sessionId) return;

    const latestStoredSession =
      useAppState.getState().breakdownProgress[sessionId];
    const stepsToPersist =
      localStepChangesRef.current ? steps : latestStoredSession?.steps ?? steps;
    const completedSteps = stepsToPersist.filter((step) => step.complete).length;
    const progress: BreakdownProgressWithStagePhotos = {
      taskName,
      categoryName,
      ownerId: authUserId,
      steps: stepsToPersist,
      progressPercent:
        stepsToPersist.length === 0
          ? 0
          : (completedSteps / stepsToPersist.length) * 100,
      beforePhotoUri,
      afterPhotoUri: latestStoredSession?.afterPhotoUri ?? null,
      earnedRewardPoints: latestStoredSession?.earnedRewardPoints ?? 0,
      taskCompleted: latestStoredSession?.taskCompleted ?? false,
      completionDate: latestStoredSession?.completionDate ?? null,
      linkedTaskId: taskId || latestStoredSession?.linkedTaskId || null,
      stagePhotoPaths: (
        latestStoredSession as BreakdownProgressWithStagePhotos | undefined
      )?.stagePhotoPaths,
    };
    saveBreakdownProgress(sessionId, progress);
    localStepChangesRef.current = false;
  }, [
    beforePhotoUri,
    categoryName,
    saveBreakdownProgress,
    sessionId,
    steps,
    taskId,
    taskName,
  ]);

  const openCamera = async () => {
    console.info('[ProgressPhoto] before photo button pressed', { stage: 0 });
    if (authLoading || !authUserId) {
      console.warn('[ProgressPhoto] before camera open denied', {
        stage: 0,
        reason: authLoading ? 'auth_loading' : 'not_signed_in',
      });
      Alert.alert(
        'Sign in required',
        'Sign in to your Moodi account before saving a before photo.'
      );
      return;
    }
    const requestedByUserId = authUserId;
    console.info('[ProgressPhoto] before camera open requested', {
      permissionGranted: Boolean(permission?.granted),
    });

    if (!permission?.granted) {
      try {
        const result = await requestPermission();
        console.info('[ProgressPhoto] before camera permission result', {
          stage: 0,
          granted: result.granted,
        });
        if (!result.granted) {
          console.warn('[ProgressPhoto] before camera open denied', {
            stage: 0,
            reason: 'permission_denied',
          });
          Alert.alert(
            'Camera permission needed',
            'Allow camera access to take a progress photo.'
          );
          return;
        }
      } catch (error) {
        console.error('[ProgressPhoto] before camera permission failed', {
          stage: 0,
          errorType: error instanceof Error ? error.name : 'UnknownError',
        });
        Alert.alert(
          'Camera permission error',
          error instanceof Error ? error.message : 'Please try again.'
        );
        return;
      }
    }

    if (authUserIdRef.current !== requestedByUserId) {
      console.warn('[ProgressPhoto] before camera open denied', {
        stage: 0,
        reason: 'account_changed',
      });
      Alert.alert(
        'Account changed',
        'Please reopen the camera from your current account.'
      );
      return;
    }

    cameraOwnerIdRef.current = requestedByUserId;
    setCameraReady(false);
    setCameraOpen(true);
    console.info('[ProgressPhoto] before camera opening', { stage: 0 });
  };

  const handleCameraButtonPress = async (button: 'Snap Photo' | 'Cancel') => {
    console.info('[ProgressPhoto] before camera action pressed', {
      action: button === 'Snap Photo' ? 'capture' : 'cancel',
      stage: 0,
    });
    if (button === 'Cancel') {
      if (uploadingBeforePhoto) return;
      setCameraOpen(false);
      setCameraReady(false);
      cameraOwnerIdRef.current = null;
      return;
    }

    if (!cameraReady) {
      console.warn('[ProgressPhoto] before capture blocked', {
        stage: 0,
        reason: 'camera_not_ready',
      });
      Alert.alert(
        'Camera is starting',
        'Wait for the camera preview, then try again.'
      );
      return;
    }

    setUploadingBeforePhoto(true);
    setPhotoUploadError(null);
    let capturedUri: string | null = null;
    let captureUserId: string | null = null;
    let failurePhase: 'capture' | 'compression' | 'upload' = 'capture';
    try {
      captureUserId = cameraOwnerIdRef.current;
      if (!captureUserId || authUserIdRef.current !== captureUserId) {
        setCameraOpen(false);
        setCameraReady(false);
        cameraOwnerIdRef.current = null;
        throw new Error('Your account changed. Please try taking the photo again.');
      }

      const camera = cameraRef.current;
      if (!camera) {
        console.error('[ProgressPhoto] before capture failed', {
          stage: 0,
          reason: 'camera_ref_unavailable',
        });
        setCameraOpen(false);
        setCameraReady(false);
        Alert.alert('Camera unavailable', 'Close the camera and try again.');
        return;
      }

      beforePhotoMutationVersionRef.current += 1;
      const photo = await camera.takePictureAsync();
      if (!photo) {
        console.error('[ProgressPhoto] before capture failed', {
          stage: 0,
          reason: 'camera_returned_no_photo',
        });
        setCameraOpen(false);
        setCameraReady(false);
        Alert.alert('Photo not captured', 'Please try taking the photo again.');
        return;
      }

      failurePhase = 'compression';
      const compressedUri = await compressPhotoUri(photo.uri);
      capturedUri = compressedUri;
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. Please try taking the photo again.');
      }
      setLocalBeforePhoto({ ownerId: captureUserId, uri: compressedUri });
      setCameraOpen(false);
      setCameraReady(false);
      console.info('[ProgressPhoto] before photo captured', { stage: 0 });

      const fileSessionId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '-');
      const fileName = `procrastination-before-${fileSessionId}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.jpg`;
      failurePhase = 'upload';
      console.info('[ProgressPhoto] before photo upload started', { stage: 0 });
      const upload = await uploadMoodiPhoto(
        compressedUri,
        fileName,
        captureUserId,
      );
      if (upload.error || !upload.path) {
        console.error('[ProgressPhoto] before photo upload failed', {
          stage: 0,
          bucket: upload.errorDetails?.bucket,
          message: upload.errorDetails?.message ?? upload.error,
          status: upload.errorDetails?.status,
          statusCode: upload.errorDetails?.statusCode,
          code: upload.errorDetails?.code,
          details: upload.errorDetails?.details,
          hint: upload.errorDetails?.hint,
        });
        throw new Error(upload.error ?? 'The before photo was not saved.');
      }
      if (!isOwnedPhotoPath(upload.path, captureUserId)) {
        throw new Error('The photo upload returned an unexpected account path.');
      }

      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      setLocalBeforePhoto((current) =>
        current?.ownerId === captureUserId && current.uri === compressedUri
          ? { ...current, storagePath: upload.path ?? undefined }
          : current
      );
      const photoRecord = await saveProgressPhotoReference({
        taskId: taskId || null,
        sessionId,
        milestone: 0,
        storagePath: upload.path,
      });
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      setLocalBeforePhoto((current) =>
        current?.ownerId === captureUserId && current.uri === compressedUri
          ? { ...current, storagePath: upload.path ?? undefined }
          : current
      );
      setBeforePhotoUri(upload.path);
      setPhotoUploadError(null);
      console.info('[ProgressPhoto] before photo upload succeeded', {
        stage: 0,
      });
      void publishMoodiEvent({
        kind: 'photo',
        title: 'Before photo saved',
        body: `Your starting photo for ${taskName} is ready.`,
        eventKey: `photo:${photoRecord.id}`,
        taskId: taskId || null,
        sessionId,
        photoId: photoRecord.id,
        milestone: 0,
        shareWithParents: Boolean(taskId),
      }).catch((error) => {
        console.warn('[MoodiNotifications] before-photo event failed', error);
      });
      setCameraOpen(false);
      setCameraReady(false);
    } catch (error) {
      setCameraOpen(false);
      setCameraReady(false);
      const message =
        error instanceof Error ? error.message : 'Please try taking the photo again.';
      console.error('[ProgressPhoto] before photo operation failed', {
        stage: 0,
        phase: failurePhase,
        errorType: error instanceof Error ? error.name : 'UnknownError',
        ...describeMoodiPhotoError(error),
      });
      setPhotoUploadError(
        capturedUri && authUserIdRef.current === captureUserId ? message : null
      );
      if (failurePhase === 'upload' && authUserIdRef.current === captureUserId) {
        void publishMoodiEvent({
          kind: 'photo',
          title: 'Photo upload needs another try',
          body: 'Your local preview is still available. Try saving the photo again.',
          eventKey: `photo-upload-failed:${sessionId}:0:${Date.now()}`,
          sessionId,
        }).catch((notificationError) => {
          console.warn('[MoodiNotifications] photo-upload-failed event failed', notificationError);
        });
      }
      Alert.alert(
        capturedUri ? 'Before photo upload failed' : 'Unable to take photo',
        message
      );
    } finally {
      cameraOwnerIdRef.current = null;
      setUploadingBeforePhoto(false);
    }
  };

  const retryBeforePhotoUpload = async () => {
    const photo = localBeforePhoto;
    const captureUserId = authUserId;
    if (
      !photo ||
      photo.ownerId !== captureUserId ||
      !captureUserId ||
      uploadingBeforePhoto
    ) {
      return;
    }

    beforePhotoMutationVersionRef.current += 1;
    setUploadingBeforePhoto(true);
    setPhotoUploadError(null);
    let phase: 'upload' | 'metadata' = photo.storagePath ? 'metadata' : 'upload';
    try {
      let storagePath = photo.storagePath;
      if (!storagePath) {
        const fileSessionId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '-');
        const fileName = `procrastination-before-${fileSessionId}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.jpg`;
        console.info('[ProgressPhoto] before photo retry started', { stage: 0 });
        const upload = await uploadMoodiPhoto(
          photo.uri,
          fileName,
          captureUserId,
        );
        if (upload.error || !upload.path) {
          console.error('[ProgressPhoto] before photo retry upload failed', {
            stage: 0,
            ...upload.errorDetails,
          });
          throw new Error(upload.error ?? 'The before photo was not saved.');
        }
        storagePath = upload.path;
        if (!isOwnedPhotoPath(storagePath, captureUserId)) {
          throw new Error('The photo upload returned an unexpected account path.');
        }
        if (authUserIdRef.current !== captureUserId) {
          throw new Error('Your account changed. The photo was not saved to this screen.');
        }
        setLocalBeforePhoto((current) =>
          current?.ownerId === captureUserId && current.uri === photo.uri
            ? { ...current, storagePath }
            : current
        );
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
        milestone: 0,
        storagePath,
      });
      if (authUserIdRef.current !== captureUserId) {
        throw new Error('Your account changed. The photo was not saved to this screen.');
      }

      setBeforePhotoUri(storagePath);
      setPhotoUploadError(null);
      console.info('[ProgressPhoto] before photo retry succeeded', { stage: 0 });
      void publishMoodiEvent({
        kind: 'photo',
        title: 'Before photo saved',
        body: `Your starting photo for ${taskName} is ready.`,
        eventKey: `photo:${photoRecord.id}`,
        taskId: taskId || null,
        sessionId,
        photoId: photoRecord.id,
        milestone: 0,
        shareWithParents: Boolean(taskId),
      }).catch((error) => {
        console.warn('[MoodiNotifications] before-photo retry event failed', error);
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Please try saving the photo again.';
      console.error('[ProgressPhoto] before photo retry failed', {
        stage: 0,
        phase,
        ...describeMoodiPhotoError(error),
      });
      setPhotoUploadError(message);
      Alert.alert('Before photo save failed', message);
    } finally {
      setUploadingBeforePhoto(false);
    }
  };

  const toggleStep = (id: string) => {
    localStepChangesRef.current = true;
    setSteps((currentSteps) =>
      currentSteps.map((step) =>
        step.id === id ? { ...step, complete: !step.complete } : step
      )
    );
  };

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Menu"
              onPress={() => setMenuOpen(true)}
              style={styles.circleButton}
            >
              <Text style={styles.circleIcon}>☰</Text>
            </Pressable>

            <Text style={styles.logo}>♡ Moodi</Text>

            <NotificationBell
              renderTrigger={({ onPress, unreadCount }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    unreadCount > 0
                      ? `Notifications, ${unreadCount} unread`
                      : 'Notifications'
                  }
                  onPress={onPress}
                  style={styles.circleButton}
                >
                  <Text style={styles.circleIcon}>🔔</Text>
                  {unreadCount > 0 ? (
                    <View style={styles.notificationBadge}>
                      <Text style={styles.notificationBadgeText}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              )}
            />
          </View>

          <View style={styles.heroCard}>
            <LinearGradient
              colors={['#402073', '#2d1557', '#241148']}
              style={styles.heroGradient}
            >
              <Text style={styles.cloudLeft}>☁</Text>
              <Text style={styles.cloudRight}>☁</Text>

              <LinearGradient
                colors={['#f5eaff', '#dfc4ff']}
                style={styles.titleBanner}
              >
                <Text style={styles.titleEyebrow}>A LITTLE SUPPORT FOR</Text>
                <Text style={styles.heroTitle}>Procrastination</Text>
              </LinearGradient>

              <Animated.Image
                source={require('../../../assets/images/procrastination/overwhelmed.png')}
                style={[
                  styles.heroIllustration,
                  { transform: [{ translateY: heroIllustrationOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Original Procrastination illustration"
              />

              <View style={styles.heroSubtitleCard}>
                <Text style={styles.heroSubtitleTitle}>Start small.</Text>
                <Text style={styles.heroSubtitle}>
                  You don’t have to do it all at once.
                </Text>
              </View>
            </LinearGradient>
          </View>

          <Pressable
            accessibilityRole="button"
            style={styles.taskCard}
            onPress={() =>
              router.push({
                pathname: '/procrastination/choose-task',
                params: {
                  task: taskName,
                  category: categoryName,
                  ...(taskId ? { taskId } : {}),
                  ...(sessionId ? { sessionId } : {}),
                  ...(beforePhotoPath ? { beforePhotoUri: beforePhotoPath } : {}),
                },
              })
            }
          >
            <View>
              <Text style={styles.smallLabel}>MY TASK</Text>
              <Text style={styles.taskTitle}>{taskName}</Text>
            </View>
            <Text style={styles.chevron}>⌄</Text>
          </Pressable>

          {taskName === defaultTask && (
            <View style={styles.clutterCard}>
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconCircle}>
                  <Text style={styles.sectionIcon}>⌂</Text>
                </View>
                <View style={styles.clutterHeading}>
                  <Text style={styles.sectionTitle}>Current Clutter</Text>
                  <Text style={styles.sectionSubtitle}>
                    {photoUploadError
                      ? 'Your photo is preview-only because upload failed.'
                      : displayBeforePhotoUri
                        ? 'Your captured before photo.'
                        : beforePhotoPath && !photoLoadError
                          ? 'Loading your saved before photo.'
                          : beforePhotoPath
                            ? 'Your saved before photo could not be loaded.'
                            : 'Reference image only — not your before photo.'}
                  </Text>
                </View>
              </View>
              <View style={styles.photoFrame}>
                {displayBeforePhotoUri ? (
                  <Image
                    source={{ uri: displayBeforePhotoUri }}
                    style={styles.photoPreviewImage}
                    resizeMode="cover"
                    accessibilityLabel="Your before photo"
                  />
                ) : beforePhotoPath && !photoLoadError ? (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoPlaceholderText}>
                      Loading your saved before photo…
                    </Text>
                  </View>
                ) : beforePhotoPath ? (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoPlaceholderText}>
                      Your saved before photo could not be loaded.
                    </Text>
                  </View>
                ) : (
                  <Image
                    source={deskReferencePhoto}
                    style={styles.photoPreviewImage}
                    resizeMode="cover"
                    accessibilityLabel="Reference image of a cluttered desk, not a user photo"
                  />
                )}
                {(displayBeforePhotoUri || (!beforePhotoPath && !photoLoadError)) && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      displayBeforePhotoUri
                        ? 'Expand your before photo'
                        : 'Expand desk reference photo'
                    }
                    onPress={() =>
                      displayBeforePhotoUri
                        ? setPhotoExpanded(true)
                        : setReferencePhotoExpanded(true)
                    }
                    style={styles.expandButton}
                  >
                    <Text style={styles.expandIcon}>⤢</Text>
                  </Pressable>
                )}
                <View style={styles.photoCaption}>
                  <Text style={styles.photoCaptionText}>
                    {clutterPhotoCaption}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.modeCard}>
            <Text style={styles.modeIcon}>📖</Text>
            <Text style={styles.modeText}>
              {`Mochi is here to help with ${categoryName}. Take it one step at a time.`}
            </Text>
          </View>

          <View style={styles.clutterCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconCircle}>
                <Text style={styles.sectionIcon}>✦</Text>
              </View>
              <View style={styles.clutterHeading}>
                <Text style={styles.sectionTitle}>Moodi Check-In</Text>
                <Text style={styles.sectionSubtitle}>
                  A before photo is optional. Start whenever you’re ready.
                </Text>
              </View>
            </View>

            {cameraOpen ? (
              <View style={styles.cameraPreviewContainer}>
                <CameraView
                  ref={cameraRef}
                  style={styles.cameraPreview}
                  facing="back"
                  onCameraReady={() => {
                    setCameraReady(true);
                    console.info('[ProgressPhoto] before camera preview ready', {
                      stage: 0,
                    });
                  }}
                  onMountError={(error) => {
                    console.error('[ProgressPhoto] before camera mount failed', {
                      stage: 0,
                      errorType: error instanceof Error ? error.name : 'CameraMountError',
                    });
                    setCameraOpen(false);
                    setCameraReady(false);
                    cameraOwnerIdRef.current = null;
                    Alert.alert('Camera unavailable', error.message);
                  }}
                />
                <Text style={styles.cameraPreviewText}>
                  Line up your workspace, then snap a photo.
                </Text>
              </View>
            ) : (
              displayBeforePhotoUri ? (
                <View style={styles.photoFrame}>
                  <Image
                    source={{ uri: displayBeforePhotoUri }}
                    style={styles.photoPreviewImage}
                    resizeMode="cover"
                    accessibilityLabel="Your before photo"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Expand your before photo"
                    onPress={() => setPhotoExpanded(true)}
                    style={styles.expandButton}
                  >
                    <Text style={styles.expandIcon}>⤢</Text>
                  </Pressable>
                  <View style={styles.photoCaption}>
                    <Text style={styles.photoCaptionText}>
                      {photoUploadError
                        ? 'Local photo preview — upload failed'
                        : uploadingBeforePhoto
                          ? 'Saving your before photo…'
                          : 'Before photo'}
                    </Text>
                  </View>
                </View>
              ) : beforePhotoPath && !photoLoadError ? (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderText}>
                    Loading your saved before photo…
                  </Text>
                </View>
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderIcon}>⌾</Text>
                  <Text style={styles.photoPlaceholderTitle}>
                    Your starting point is up to you
                  </Text>
                  <Text style={styles.photoPlaceholderText}>
                    {photoLoadError
                      ? 'Your saved photo could not be loaded. Retake it or skip straight to your first step.'
                      : 'Take a before photo, or skip straight to your first step.'}
                  </Text>
                </View>
              )
            )}
          </View>

          {cameraOpen ? (
            <View style={styles.cameraButtonRow}>
              {(['Snap Photo', 'Cancel'] as const).map((button) => (
                <Pressable
                  key={button}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: uploadingBeforePhoto }}
                  disabled={uploadingBeforePhoto}
                  style={[
                    styles.cameraButton,
                    button === 'Snap Photo' && styles.snapButton,
                  ]}
                  onPress={() => handleCameraButtonPress(button)}
                >
                  <Text
                    style={[
                      styles.cameraButtonText,
                      button === 'Snap Photo' && styles.snapButtonText,
                    ]}
                  >
                    {button === 'Snap Photo'
                      ? uploadingBeforePhoto
                        ? 'Saving Photo…'
                        : '⌾  Snap Photo'
                      : button}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: uploadingBeforePhoto }}
                disabled={uploadingBeforePhoto}
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.photoAction,
                  pressed && styles.pressed,
                ]}
                onPress={openCamera}
              >
                <Text style={styles.actionIcon}>📷</Text>
                <Text style={styles.actionText}>
                  {uploadingBeforePhoto
                    ? 'Saving Photo…'
                    : displayBeforePhotoUri
                      ? 'Retake Before Photo'
                      : 'Take Before Photo'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: uploadingBeforePhoto }}
                disabled={uploadingBeforePhoto}
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.breakDownAction,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/procrastination/choose-task',
                    params: {
                      task: taskName,
                      category: categoryName,
                      ...(taskId ? { taskId } : {}),
                      ...(sessionId ? { sessionId } : {}),
                      ...(beforePhotoPath
                        ? { beforePhotoUri: beforePhotoPath }
                        : {}),
                    },
                  })
                }
              >
                <Text style={styles.actionIcon}>✦</Text>
                <Text style={styles.actionText}>Help Me Start</Text>
              </Pressable>
            </View>
          )}
          {photoUploadError &&
            localBeforePhoto?.ownerId === authUserId &&
            !cameraOpen && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry saving the before photo"
                accessibilityState={{ disabled: uploadingBeforePhoto }}
                disabled={uploadingBeforePhoto}
                onPress={() => void retryBeforePhotoUpload()}
                style={({ pressed }) => [
                  styles.retryUploadButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.retryUploadButtonText}>
                  {uploadingBeforePhoto ? 'Retrying upload…' : 'Retry Photo Upload'}
                </Text>
              </Pressable>
            )}

          <View style={[styles.lowerGrid, wideLayout && styles.lowerGridWide]}>
            <View
              style={[styles.sectionCard, wideLayout && styles.wideColumn]}
            >
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconCircle}>
                  <Text style={styles.sectionIcon}>✓</Text>
                </View>
                <Text style={styles.sectionTitle}>Small Steps</Text>
              </View>

              {steps.map((step) => (
                <Pressable
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: step.complete }}
                  style={[
                    styles.stepButton,
                    step.complete && styles.stepComplete,
                  ]}
                  onPress={() => toggleStep(step.id)}
                >
                  <View
                    style={[
                      styles.stepCheckCircle,
                      step.complete && styles.stepCheckCircleComplete,
                    ]}
                  >
                    <Text style={styles.stepCheck}>
                      {step.complete ? '✓' : ''}
                    </Text>
                  </View>
                  <Text style={styles.stepText}>{step.label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={wideLayout && styles.wideColumn}>
              <View style={styles.rewardCard}>
                <View style={styles.rewardHeader}>
                  <Text style={styles.rewardTitle}>🎁 Reward Progress</Text>
                  <Text style={styles.rewardCount}>
                    {completedCount}/{totalCount}
                  </Text>
                </View>

                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{
                    min: 0,
                    max: totalCount,
                    now: completedCount,
                  }}
                  style={styles.rewardTrack}
                >
                  <View
                    style={[
                      styles.rewardFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>

                <View style={styles.rewardBottom}>
                  <View style={styles.rewardInfo}>
                    <Text style={styles.rewardSmall}>Complete 1 real step</Text>
                    <Text style={styles.rewardSmall}>= +1 reward point</Text>
                  </View>

                  <View style={styles.snackBox}>
                    {/* Hey Sheree, I swapped the berry emojis for Deijon's snack sprite so all our screens stay uniform.
                        If it looks good on your end, just remove this comment and your old line below! */}
                    {/* <Text style={styles.snackEmoji}>🫐🍓</Text> */}
                    <Image source={SNACK_ITEM_IMG} style={{ width: 28, height: 28, marginBottom: 4 }} resizeMode="contain" />
                    <Text style={styles.snackLabel}>Next Snack</Text>
                    <Text style={styles.snackName}>Berry Bites</Text>
                  </View>
                </View>
              </View>

              <View style={styles.motivationCard}>
                <Text style={styles.motivationHeart}>♡</Text>
                <Text style={styles.motivationText}>
                  {encouragement}
                </Text>
              </View>
            </View>
          </View>

        </View>
      </ScrollView>

      <BottomNav activeTab="procrastination" />

      {menuOpen && (
        <View style={styles.menuOverlay}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Quick Navigation</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                onPress={() => setMenuOpen(false)}
                style={styles.menuClose}
              >
                <Text style={styles.menuCloseText}>×</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push('/tasks/calendar-view');
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Home</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push('/(tabs)/PetOasis');
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Oasis</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.replace({
                  pathname: '/procrastination/choose-task',
                  params: {
                    task: taskName,
                    category: categoryName,
                    ...(taskId ? { taskId } : {}),
                    ...(sessionId ? { sessionId } : {}),
                    ...(beforePhotoPath
                      ? { beforePhotoUri: beforePhotoPath }
                      : {}),
                  },
                });
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Choose Your Task</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push({
                  pathname: '/procrastination/progress',
                  params: {
                    task: taskName,
                    category: categoryName,
                    ...(taskId ? { taskId } : {}),
                    ...(sessionId ? { sessionId } : {}),
                    ...(beforePhotoPath
                      ? { beforePhotoUri: beforePhotoPath }
                      : {}),
                  },
                });
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Break It Down / Progress</Text>
            </Pressable>
          </View>
        </View>
      )}
      {photoExpanded && displayBeforePhotoUri && !cameraOpen && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={{ uri: displayBeforePhotoUri }}
            style={styles.fullscreenPhotoImage}
            resizeMode="contain"
            accessibilityLabel="Expanded before photo"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close expanded photo"
            onPress={() => setPhotoExpanded(false)}
            style={styles.fullscreenClose}
          >
            <Text style={styles.fullscreenCloseText}>Close  ×</Text>
          </Pressable>
        </View>
      )}
      {referencePhotoExpanded && !cameraOpen && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={deskReferencePhoto}
            style={styles.fullscreenPhotoImage}
            resizeMode="contain"
            accessibilityLabel="Expanded desk reference image, not a user photo"
          />
          <Text style={styles.fullscreenDisclaimer}>
            Reference image — not your photo
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close desk reference photo"
            onPress={() => setReferencePhotoExpanded(false)}
            style={styles.fullscreenClose}
          >
            <Text style={styles.fullscreenCloseText}>Close  ×</Text>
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
    paddingTop: 16,
    paddingBottom: 26,
  },
  content: {
    width: '100%',
    maxWidth: 980,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#5E168D',
    borderWidth: 2,
    borderColor: MOODI_THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderWidth: 1,
    borderColor: '#5E168D',
  },
  notificationBadgeText: {
    color: '#35145E',
    fontSize: 10,
    fontWeight: '800',
  },
  circleIcon: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
  },
  logo: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 27,
    fontWeight: 'bold',
  },
  heroCard: {
    borderRadius: 30,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 180, 255, 0.72)',
    overflow: 'hidden',
    shadowColor: '#d49aff',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  heroGradient: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 18,
    alignItems: 'center',
    position: 'relative',
  },
  cloudLeft: {
    position: 'absolute',
    top: 16,
    left: 18,
    color: 'rgba(255,255,255,0.12)',
    fontSize: 46,
  },
  cloudRight: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    color: 'rgba(255,255,255,0.11)',
    fontSize: 56,
  },
  titleBanner: {
    width: '100%',
    maxWidth: 540,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.72)',
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#f1c8ff',
    shadowOpacity: 0.35,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  titleEyebrow: {
    color: '#75439C',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heroTitle: {
    color: '#40166D',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 1,
  },
  heroIllustration: {
    width: '100%',
    maxWidth: 420,
    height: 500,
    marginTop: 4,
    shadowColor: '#d49aff',
    shadowOpacity: 0.36,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  heroSubtitleCard: {
    width: '100%',
    maxWidth: 470,
    marginTop: 6,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(242, 207, 255, 0.68)',
    backgroundColor: 'rgba(114, 66, 160, 0.34)',
    shadowColor: '#e4aaff',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  heroSubtitleTitle: {
    color: '#FFE6A6',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  heroSubtitle: {
    color: '#f3e7ff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 3,
  },
  taskCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  smallLabel: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  taskTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 2,
  },
  chevron: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 30,
  },
  modeCard: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.18)',
  },
  modeIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  modeText: {
    flex: 1,
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
  },
  clutterCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 26,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    shadowColor: '#b777ff',
    shadowOpacity: 0.17,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    backgroundColor: 'rgba(190, 145, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIcon: {
    color: '#e8d5ff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  clutterHeading: {
    flex: 1,
  },
  sectionTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  photoFrame: {
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#281745',
    borderWidth: 1,
    borderColor: 'rgba(231, 211, 255, 0.45)',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    minHeight: 150,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(231, 211, 255, 0.45)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  photoPlaceholderIcon: {
    color: '#E8D5FF',
    fontSize: 35,
    marginBottom: 5,
  },
  photoPlaceholderTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  photoPlaceholderText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  expandButton: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  expandIcon: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 27,
  },
  photoCaption: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  photoCaptionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  cameraPreviewContainer: {
    height: 260,
  },
  cameraPreview: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  cameraPreviewText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  retryUploadButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    marginTop: -10,
    marginBottom: 14,
    paddingHorizontal: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4d2d78',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  retryUploadButtonText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  actionButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#c69aff',
    shadowOpacity: 0.22,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  photoAction: {
    backgroundColor: '#6f43b3',
    borderColor: '#d7b4ff',
  },
  breakDownAction: {
    backgroundColor: '#a44dd0',
    borderColor: '#f1c8ff',
  },
  actionIcon: {
    color: '#FFFFFF',
    fontSize: 17,
    marginRight: 6,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.98 }],
  },
  cameraButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  cameraButton: {
    flex: 1,
    minHeight: 54,
    backgroundColor: '#f1e4ff',
    borderColor: '#d7b4ff',
    borderWidth: 1,
    borderRadius: 17,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapButton: {
    backgroundColor: MOODI_THEME.colors.gold,
    borderColor: '#fff0a8',
  },
  cameraButtonText: {
    color: '#321143',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  snapButtonText: {
    color: MOODI_THEME.colors.goldText,
  },
  lowerGrid: {
    marginBottom: 5,
  },
  lowerGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  wideColumn: {
    flex: 1,
  },
  sectionCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  stepButton: {
    backgroundColor: 'rgba(232, 199, 246, 0.96)',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 13,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  stepComplete: {
    backgroundColor: '#c9f2ba',
  },
  stepCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#75439C',
    marginRight: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCheckCircleComplete: {
    backgroundColor: '#409468',
    borderColor: '#409468',
  },
  stepCheck: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  stepText: {
    color: '#321143',
    fontSize: 15,
    fontWeight: '600',
  },
  rewardCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    padding: 17,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  rewardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rewardTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 19,
    fontWeight: 'bold',
  },
  rewardCount: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: 'bold',
  },
  rewardTrack: {
    height: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(216,184,231,0.7)',
    marginTop: 13,
    overflow: 'hidden',
  },
  rewardFill: {
    height: '100%',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 12,
  },
  rewardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    alignItems: 'center',
  },
  rewardInfo: {
    flex: 1,
  },
  rewardSmall: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
  },
  snackBox: {
    alignItems: 'center',
    marginLeft: 12,
  },
  snackEmoji: {
    fontSize: 29,
  },
  snackLabel: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
  },
  snackName: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  motivationCard: {
    backgroundColor: '#f3e5ff',
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#dcbaff',
    shadowColor: '#c68cff',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  motivationHeart: {
    color: '#a42fc7',
    fontSize: 35,
    marginRight: 12,
  },
  motivationText: {
    flex: 1,
    color: '#54146b',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  fullscreenPhoto: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    backgroundColor: 'rgba(12, 5, 24, 0.98)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  fullscreenPhotoImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenDisclaimer: {
    position: 'absolute',
    bottom: 22,
    color: '#FFFFFF',
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  menuOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 15,
    backgroundColor: 'rgba(12, 5, 24, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  menuCard: {
    width: '100%',
    maxWidth: 360,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    backgroundColor: MOODI_THEME.colors.cardBg,
    shadowColor: '#B777FF',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  menuTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  menuClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  menuCloseText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 25,
    lineHeight: 28,
  },
  menuItem: {
    marginTop: 9,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.3)',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
  },
  menuItemText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  fullscreenClose: {
    position: 'absolute',
    top: 20,
    right: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  fullscreenCloseText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

