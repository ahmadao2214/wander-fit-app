import type { ReactNode } from 'react'
import { YStack } from 'tamagui'
import { Redirect } from 'expo-router'
import { FirstRunLoading, FirstRunRevealScreen, SavePlanSheet } from '../../components/screens/onboarding'
import { useFirstRunReveal } from '../../hooks/useFirstRunScreens'
import { useSavePlanSheet } from '../../hooks/useSavePlanSheet'
import { dayLabel, firstTrainingDate } from '../../lib/firstRun'
import { FIRST_RUN_SCHEME } from '../../lib/firstRunScreens'
import type { SportSlug } from '../../lib/sportTokens'

/** The Save plan sheet over the reveal; its state lives in `useSavePlanSheet`. */
function SavePlan({ sport, nextLabel, children }: { sport: SportSlug; nextLabel: string; children: (show: () => void) => ReactNode }) {
  const { show, ...sheet } = useSavePlanSheet({ nextLabel })
  return (
    <YStack flex={1}>
      {children(show)}
      <SavePlanSheet {...sheet} sport={sport} scheme={FIRST_RUN_SCHEME} testID="save-plan" />
    </YStack>
  )
}

/**
 * Step 5: the play, the plan's facts, and Save my plan. An athlete who lands
 * here with a gap in the answers goes to the first unanswered step.
 */
export default function FirstRunReveal() {
  const adapted = useFirstRunReveal()
  if (adapted.state === 'redirect') return <Redirect href={adapted.to} />
  if (adapted.state === 'loading') return <FirstRunLoading scheme={FIRST_RUN_SCHEME} label="Building your plan…" testID="reveal-loading" />

  const nextLabel = dayLabel(firstTrainingDate(adapted.props.trainingDays, adapted.now), adapted.now)
  return (
    <SavePlan sport={adapted.sport} nextLabel={nextLabel}>
      {(show) => <FirstRunRevealScreen {...adapted.props} onSavePlan={show} testID="first-run-reveal" />}
    </SavePlan>
  )
}
