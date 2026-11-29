import { useState, useCallback, useRef, useMemo } from 'react'
import {
  YStack,
  XStack,
  Text,
  Button,
  Spinner,
  AlertDialog,
  ScrollView,
  styled,
  Theme,
} from 'tamagui'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { 
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  Trophy,
  Timer,
} from '@tamagui/lucide-icons'
import { ExerciseTypeIcon } from '../../../../components/workout/ExerciseTypeIcon'
import { SetTracker } from '../../../../components/workout/SetTracker'
import { InstructionsAccordion } from '../../../../components/workout/InstructionsAccordion'
import { ExerciseQueue } from '../../../../components/workout/ExerciseQueue'
import { WarmupSection, type WarmupExercise } from '../../../../components/workout/WarmupSection'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PanResponder, Platform, Vibration, Animated, Pressable } from 'react-native'
import { formatClock } from '../../../../lib/workoutExecution'
import { useWorkoutExecution } from '../../../../hooks/useWorkoutExecution'
import { phaseWord } from '../../../../lib/sportScreen'
import { useSportScheme } from '../../../../hooks/useSportScheme'
import { Display, Title, SectionTitle, Body, Supporting, Caption, numeric, TYPE_SCALE } from '../../../../components/Typography'

// ─────────────────────────────────────────────────────────────────────────────
// STYLED COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

// Ticks every second, so its digits are fixed-width
const TimerDisplay = styled(Text, {
  fontFamily: '$body',
  fontWeight: '700',
  fontSize: TYPE_SCALE.section.size,
  lineHeight: TYPE_SCALE.section.lineHeight,
  fontVariant: ['tabular-nums'],
})

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Workout Execution Screen
 * 
 * Full-screen single-exercise focus with:
 * - Progress header with timer
 * - Exercise type icon
 * - Set tracking pills (tap to complete, long-press to edit)
 * - Instructions accordion
 * - Navigation controls
 * - Swipe drawer for exercise queue
 * - Intensity-based theming (green/yellow/red)
 *
 * It sits on the basketball sport theme (issue #209): the instrument ground,
 * chalk or ink words, the neutral button face. It is a workout logger, so it
 * draws no court and no play.
 */
export default function WorkoutExecutionScreen() {
  const scheme = useSportScheme()
  return (
    <Theme name={scheme}>
      <WorkoutExecution />
    </Theme>
  )
}

function WorkoutExecution() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { id: sessionId } = useLocalSearchParams<{ id: string }>()

  // The session, its clock, the warm-up, the queue, the set log, pause and finish
  const execution = useWorkoutExecution(sessionId)
  const {
    session,
    template,
    lastCompletedSession,
    queue,
    warmup,
    completionAt,
    currentExercise,
    currentCompletion,
    previousSets: previousSetsForCurrentExercise,
    elapsedSeconds: elapsedTime,
  } = execution
  const currentExerciseIndex = queue.position
  const orderedExercises = queue.exercises

  // What is open on top of the logger
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [queueOpen, setQueueOpen] = useState(false)
  const [showCompletionDialog, setShowCompletionDialog] = useState(false)
  const [showReassessmentPrompt, setShowReassessmentPrompt] = useState(false)
  const [reassessmentPhase, setReassessmentPhase] = useState<string | null>(null)

  // Haptic feedback helper
  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Vibration.vibrate(15)
    }
  }, [])

  // Animation for swipe feedback
  const slideAnim = useRef(new Animated.Value(0)).current

  const animateSlide = useCallback((direction: 'left' | 'right') => {
    Animated.sequence([
      Animated.timing(slideAnim, {
        toValue: direction === 'left' ? -30 : 30,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start()
  }, [slideAnim])

  // Swipe gesture handler
  const { stepBack, stepForward } = queue
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 20
        },
        onPanResponderRelease: (_, gestureState) => {
          const { dx } = gestureState
          const swipeThreshold = 80

          if (dx > swipeThreshold && stepBack()) {
            triggerHaptic()
            animateSlide('right')
          } else if (dx < -swipeThreshold && stepForward()) {
            triggerHaptic()
            animateSlide('left')
          }
        },
      }),
    [triggerHaptic, animateSlide, stepBack, stepForward]
  )

  // Next saves and moves on; at the last exercise it offers to finish
  const goToNextExercise = async () => {
    const moved = await execution.next()
    if (!moved) setShowCompletionDialog(true)
  }

  const handleCompleteWorkout = async () => {
    const outcome = await execution.complete()
    setShowCompletionDialog(false)
    if (outcome.kind === 'reassessment') {
      // Show reassessment prompt instead of navigating away
      setReassessmentPhase(outcome.phase)
      setShowReassessmentPrompt(true)
      return
    }
    router.replace('/(athlete)')
  }

  // Exit: pause the workout. The logged sets are saved and Today offers Resume.
  const handlePauseWorkout = async () => {
    const paused = await execution.pauseAndExit()
    if (paused) setShowExitDialog(false)
    router.replace('/(athlete)')
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    if (queue.reorder(fromIndex, toIndex)) triggerHaptic()
  }

  const currentSetCount = currentExercise ? (currentExercise.scaledSets ?? currentExercise.sets) : 0

  // Loading state
  if (!session || !template) {
    return (
      <YStack flex={1} bg="$background" items="center" justify="center" gap="$4">
        <Spinner size="large" color="$color" />
        <Text fontFamily="$body" color="$color10">Loading workout...</Text>
      </YStack>
    )
  }

  // Show warmup flow screen before main execution (must be before
  // the !currentExercise guard so warmup renders even when main
  // exercises haven't loaded yet, e.g. during initial state setup)
  if (warmup.active) {
    return (
      <WarmupSection
        exercises={warmup.steps as WarmupExercise[]}
        totalDuration={warmup.minutes}
        onComplete={warmup.finish}
        onBack={() => router.back()}
        mode="flow"
      />
    )
  }

  if (!currentExercise) {
    return (
      <YStack flex={1} bg="$background" items="center" justify="center" gap="$4">
        <Text fontFamily="$body">No exercises found in this workout</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </YStack>
    )
  }

  const exerciseDetails = currentExercise.exercise
  const completedCount = execution.totals.exercisesCompleted
  const isLastExercise = queue.isLast

  return (
    <YStack flex={1} bg="$background" items="center" testID="execute-screen">
      {/* Constrain width for web */}
      <YStack flex={1} width="100%" maxW={600}>
        {/* Header */}
        <XStack
          px="$4"
          pt={insets.top + 8}
          pb="$3"
          items="center"
          justify="space-between"
          bg="$surface"
        >
          <Pressable
            onPress={() => setShowExitDialog(true)}
            hitSlop={8}
            testID="execute-exit"
            accessibilityRole="button"
            accessibilityLabel="Exit workout"
          >
            <X size={28} color="$color" />
          </Pressable>

          {/* Dot Stepper Progress */}
          {/* Done = solid dot, current = wide pill, upcoming = hollow ring:
              the shape carries the state, so it never depends on color alone */}
          {/* The dots are also the visible way into the exercise list: a 44pt-tall
              button in the header, instead of only the narrow edge tab */}
          <Pressable
            onPress={() => setQueueOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Exercise ${currentExerciseIndex + 1} of ${orderedExercises.length}, ${
              orderedExercises.filter((_, idx) => completionAt(idx)?.completed).length
            } done`}
            accessibilityHint="Shows every exercise in this workout"
            testID="exercise-progress"
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}
          >
          <XStack items="center" gap="$1.5">
            {orderedExercises.map((_, idx) => {
              const isCompleted = completionAt(idx)?.completed
              const isCurrent = idx === currentExerciseIndex
              return (
                <YStack
                  key={idx}
                  width={isCurrent ? 18 : 8}
                  height={8}
                  rounded={100}
                  bg={isCurrent || isCompleted ? '$color12' : 'transparent'}
                  borderWidth={isCurrent || isCompleted ? 0 : 1.5}
                  borderColor={isCurrent || isCompleted ? undefined : '$color8'}
                />
              )
            })}
          </XStack>
          </Pressable>

          <XStack items="center" gap="$1.5">
            <Timer size={16} color="$color10" />
            <TimerDisplay color="$color10">
              {formatClock(elapsedTime)}
            </TimerDisplay>
          </XStack>
        </XStack>

        {/* Main Content */}
        <ScrollView 
          flex={1}
          showsVerticalScrollIndicator={false}
          {...panResponder.panHandlers}
        >
          <Animated.View style={{ transform: [{ translateX: slideAnim }] }}>
            <YStack px="$4" py="$5" gap="$5">
              {/* Exercise Icon */}
              <YStack items="center" py="$3">
                <YStack
                  bg="$color3"
                  p="$4"
                  rounded="$10"
                >
                  <ExerciseTypeIcon
                    tags={exerciseDetails?.tags || []}
                    size={48}
                    color="$color10"
                  />
                </YStack>
              </YStack>

              {/* Exercise Name and Prescription */}
              <YStack items="center" gap="$3">
                <Display testID="execute-exercise-name" text="center" accessibilityRole="header">
                  {exerciseDetails?.name || 'Exercise'}
                </Display>

                {/* Prominent sets x reps badge */}
                <XStack
                  bg="$color3"
                  px="$4"
                  py="$2.5"
                  rounded="$4"
                  items="center"
                  gap="$2"
                >
                  <SectionTitle accessibilityRole={undefined} fontWeight="700" style={numeric}>
                    {currentSetCount} {currentSetCount === 1 ? 'set' : 'sets'}
                  </SectionTitle>
                  <Body color="$color10">×</Body>
                  <SectionTitle accessibilityRole={undefined} fontWeight="700" style={numeric}>
                    {currentExercise.scaledReps ?? currentExercise.reps}
                  </SectionTitle>
                </XStack>

                {currentExercise.tempo && (
                  <Supporting color="$color9">
                    {currentExercise.tempo} tempo
                  </Supporting>
                )}
                {/* TODO: Add targetWeight display when schema is updated */}
              </YStack>

              {/* Set Tracker */}
              {currentCompletion && (
                <SetTracker
                  sets={currentCompletion.sets}
                  prescribedReps={currentExercise.scaledReps ?? currentExercise.reps}
                  prescribedSets={currentExercise.scaledSets ?? currentExercise.sets}
                  onSetUpdate={execution.updateSet}
                  previousSets={previousSetsForCurrentExercise}
                />
              )}

              {/* Instructions Accordion */}
              <InstructionsAccordion
                instructions={exerciseDetails?.instructions}
                equipment={exerciseDetails?.equipment}
                notes={currentExercise.notes}
              />
            </YStack>
          </Animated.View>
        </ScrollView>

        {/* Navigation Controls */}
        <XStack
          px="$4"
          py="$2"
          gap="$3"
        >
          <Button
            flex={1}
            size="$5"
            bg="$color3"
            icon={ChevronLeft}
            disabled={currentExerciseIndex === 0}
            opacity={currentExerciseIndex === 0 ? 0.5 : 1}
            fontFamily="$body" fontWeight="700"
            color="$color11"
            rounded="$4"
            onPress={queue.stepBack}
          >
            Previous
          </Button>
          
          <Button
            flex={1}
            size="$5"
            bg="$primary"
            color="$background"
            iconAfter={isLastExercise ? Trophy : ChevronRight}
            fontSize={18}
            fontFamily="$body" fontWeight="700"
            rounded="$4"
            pressStyle={{ bg: '$primaryPress', scale: 0.98 }}
            onPress={goToNextExercise}
            testID="execute-next"
          >
            {isLastExercise ? 'Finish' : 'Next'}
          </Button>
        </XStack>
      </YStack>

      {/* Exercise Queue Drawer */}
      <ExerciseQueue
        exercises={orderedExercises.map((ex, idx) => ({
          exerciseId: ex.exerciseId.toString(),
          name: ex.exercise?.name || `Exercise ${idx + 1}`,
          sets: ex.sets,
          reps: ex.reps,
          scaledSets: ex.scaledSets,
          scaledReps: ex.scaledReps,
          completed: completionAt(idx)?.completed || false,
        }))}
        currentIndex={currentExerciseIndex}
        onExerciseSelect={queue.goTo}
        onReorder={handleReorder}
        open={queueOpen}
        onOpenChange={setQueueOpen}
      />

      {/* Exit Confirmation Dialog */}
      <AlertDialog open={showExitDialog} onOpenChange={setShowExitDialog}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay
            key="overlay"
            animation="quick"
            opacity={0.5}
            enterStyle={{ opacity: 0 }}
            exitStyle={{ opacity: 0 }}
          />
          <AlertDialog.Content
            bg="$surface"
            elevate
            key="content"
            animation={[
              'quick',
              {
                opacity: {
                  overshootClamping: true,
                },
              },
            ]}
            enterStyle={{ x: 0, y: -20, opacity: 0, scale: 0.9 }}
            exitStyle={{ x: 0, y: 10, opacity: 0, scale: 0.95 }}
            x={0}
            scale={1}
            opacity={1}
            y={0}
            p="$5"
            mx="$4"
            rounded="$5"
          >
            <YStack gap="$3">
              <AlertDialog.Title fontFamily="$body" fontWeight="700" fontSize={18} lineHeight={24}>
                Pause this workout?
              </AlertDialog.Title>
              <AlertDialog.Description fontFamily="$body" color="$color10">
                Your logged sets are saved. Pick up where you left off from Today.
              </AlertDialog.Description>
              
              <XStack gap="$3" pt="$2">
                <AlertDialog.Cancel asChild>
                  <Button 
                    flex={1} 
                    bg="$background"
                    borderWidth={2}
                    borderColor="$borderColor"
                    fontFamily="$body" fontWeight="700"
                    color="$color11"
                    rounded="$4"
                  >
                    Keep going
                  </Button>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  {/* Not red: pausing keeps everything, so it isn't destructive */}
                  <Button 
                    flex={1} 
                    bg="$primary"
                    color="$background"
                    fontFamily="$body" fontWeight="700"
                    rounded="$4"
                    onPress={handlePauseWorkout}
                    testID="exit-pause"
                  >
                    Pause and exit
                  </Button>
                </AlertDialog.Action>
              </XStack>
            </YStack>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>

      {/* Completion Dialog */}
      <AlertDialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay
            key="overlay"
            animation="quick"
            opacity={0.5}
            enterStyle={{ opacity: 0 }}
            exitStyle={{ opacity: 0 }}
          />
          <AlertDialog.Content
            bg="$surface"
            elevate
            key="content"
            animation={[
              'quick',
              {
                opacity: {
                  overshootClamping: true,
                },
              },
            ]}
            enterStyle={{ x: 0, y: -20, opacity: 0, scale: 0.9 }}
            exitStyle={{ x: 0, y: 10, opacity: 0, scale: 0.95 }}
            x={0}
            scale={1}
            opacity={1}
            y={0}
            p="$6"
            mx="$4"
            rounded="$5"
          >
            <YStack gap="$5" items="center">
              <YStack
                width={80}
                height={80}
                bg="$primary"
                rounded="$10"
                items="center"
                justify="center"
              >
                <Trophy size={40} color="$background" />
              </YStack>
              
              <YStack items="center" gap="$1">
                <Display>Workout complete!</Display>
                <Text fontFamily="$body" color="$color10">
                  Great work today
                </Text>
              </YStack>
              
              <XStack gap="$6">
                <YStack items="center">
                  <Title color="$color" style={numeric}>
                    {formatClock(elapsedTime)}
                  </Title>
                  <Caption color="$color10">
                    Duration
                  </Caption>
                </YStack>
                <YStack items="center">
                  <Title color="$color" style={numeric}>
                    {completedCount}/{orderedExercises.length}
                  </Title>
                  <Caption color="$color10">
                    Exercises
                  </Caption>
                </YStack>
                <YStack items="center">
                  <Title color="$color11" style={numeric}>
                    {execution.totals.setsLogged}
                  </Title>
                  <Caption color="$color10">
                    Sets
                  </Caption>
                </YStack>
              </XStack>

              {/* Comparison with previous session */}
              {lastCompletedSession && (
                <YStack
                  width="100%"
                  bg="$color2"
                  p="$3"
                  rounded="$3"
                  borderWidth={1}
                  borderColor="$borderColor"
                >
                  <Caption color="$color10" mb="$2">
                    vs. Previous ({new Date(lastCompletedSession.completedAt || 0).toLocaleDateString()})
                  </Caption>
                  <XStack gap="$4" justify="space-around">
                    <YStack items="center">
                      <Supporting fontWeight="600" color={
                        elapsedTime < (lastCompletedSession.totalDurationSeconds || 0)
                          ? '$success'
                          : elapsedTime > (lastCompletedSession.totalDurationSeconds || 0)
                            ? '$red10'
                            : '$color11'
                      }>
                        {elapsedTime < (lastCompletedSession.totalDurationSeconds || 0) ? '-' : '+'}
                        {Math.abs(Math.round((elapsedTime - (lastCompletedSession.totalDurationSeconds || 0)) / 60))} min
                      </Supporting>
                      <Caption color="$color9">
                        Time
                      </Caption>
                    </YStack>
                    <YStack items="center">
                      <Supporting fontWeight="600" color="$color11">
                        {lastCompletedSession.exercises?.filter(e => e.completed && !e.skipped).length || 0}
                      </Supporting>
                      <Caption color="$color9">
                        Prev Exercises
                      </Caption>
                    </YStack>
                  </XStack>
                </YStack>
              )}
              
              <Button 
                width="100%"
                size="$5"
                bg="$primary" 
                color="$background"
                icon={Check}
                fontFamily="$body" fontWeight="700"
                rounded="$4"
                pressStyle={{ bg: '$primaryPress', scale: 0.98 }}
                onPress={handleCompleteWorkout}
              >
                Done
              </Button>
            </YStack>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>

      {/* Reassessment Prompt Dialog */}
      <AlertDialog open={showReassessmentPrompt} onOpenChange={setShowReassessmentPrompt}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay
            key="overlay"
            animation="quick"
            opacity={0.5}
            enterStyle={{ opacity: 0 }}
            exitStyle={{ opacity: 0 }}
          />
          <AlertDialog.Content
            bg="$surface"
            elevate
            key="content"
            animation={[
              'quick',
              {
                opacity: {
                  overshootClamping: true,
                },
              },
            ]}
            enterStyle={{ x: 0, y: -20, opacity: 0, scale: 0.9 }}
            exitStyle={{ x: 0, y: 10, opacity: 0, scale: 0.95 }}
            x={0}
            scale={1}
            opacity={1}
            y={0}
            p="$6"
            mx="$4"
            rounded="$5"
          >
            <YStack gap="$5" items="center">
              {/* The block's time is up, which is not the same as every session
                  done, so no trophy here; the recap screen tells which it was */}
              <YStack items="center" gap="$2">
                <Title text="center">Your {phaseWord(reassessmentPhase)} block is over</Title>
                <Body color="$color11" text="center">
                  A short check-in, then you choose: move on or repeat {phaseWord(reassessmentPhase)}.
                </Body>
              </YStack>

              <Button
                width="100%"
                size="$5"
                bg="$primary"
                color="$background"
                fontFamily="$body" fontWeight="700"
                rounded="$4"
                pressStyle={{ bg: '$primaryPress', scale: 0.98 }}
                onPress={() => {
                  setShowReassessmentPrompt(false)
                  router.replace('/(reassessment)/celebration' as any)
                }}
              >
                Start check-in
              </Button>
              <Button
                width="100%"
                size="$4"
                bg="transparent"
                color="$color10"
                fontFamily="$body"
                onPress={() => {
                  setShowReassessmentPrompt(false)
                  router.replace('/(athlete)')
                }}
              >
                I'll do it later
              </Button>
            </YStack>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>
    </YStack>
  )
}
