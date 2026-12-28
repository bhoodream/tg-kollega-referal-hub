import React from 'react'
import { readOpportunityCompanyName } from '../lib/opportunityCardModel'
import type { TrOpportunity } from '../lib/types'
import { AppIcon } from './icons/AppIcon'
import { AppListRow } from './ui/AppListRow'

type OpportunityListRowProps = {
  opportunity: Pick<TrOpportunity, 'id' | 'title' | 'company'>
  onPress?: () => void
  trailing?: React.ReactNode
}

export const OpportunityLeadingIcon: React.FC = () => (
  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
    <AppIcon name="Briefcase" size="sm" />
  </span>
)

export const OpportunityListRow: React.FC<OpportunityListRowProps> = ({
  opportunity,
  onPress,
  trailing,
}) => (
  <AppListRow
    title={opportunity.title}
    subtitle={readOpportunityCompanyName(opportunity)}
    leading={<OpportunityLeadingIcon />}
    trailing={trailing}
    onPress={onPress}
  />
)
