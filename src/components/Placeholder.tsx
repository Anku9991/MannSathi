import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from './AppText';
import { Card } from './Card';
import { Screen } from './Screen';
import { ScreenHeader } from './ScreenHeader';

/** Temporary page for screens that arrive in later build phases. */
export function Placeholder({ title, back = false }: { title: string; back?: boolean }) {
  const { t } = useTranslation();
  return (
    <Screen>
      {back ? <ScreenHeader title={title} /> : <AppText variant="title">{title}</AppText>}
      <Card>
        <AppText color="textMuted">{t('placeholder.comingSoon')}</AppText>
      </Card>
    </Screen>
  );
}
