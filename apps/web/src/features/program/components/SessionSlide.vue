<script setup lang="ts">
import { Button } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { AdviceTopicKind } from '@stamina/contracts';
import { useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { RouteName } from '../../../enums/route-name.ts';
import { AdviceButton } from '../../advice/index.ts';
import { SessionProgress } from '../enums/session-progress.ts';
import type { SessionSlideProps } from '../types.ts';
import { formatDate } from '../utils/format-date.ts';

const props = defineProps<SessionSlideProps>();

const { t } = useI18n();
const headingId = useId();
</script>

<template>
  <Card :as="CardElement.Article" :labelled-by="headingId" data-testid="session-slide">
    <div class="flex h-full flex-col justify-between gap-6">
      <header class="flex items-start justify-between gap-2">
        <div class="flex min-w-0 flex-col gap-1">
          <h2 :id="headingId" class="text-xl font-medium text-text">
            {{ formatDate(props.session.date, props.locale) }}
          </h2>
          <p class="text-base text-text-muted">
            {{ t(`program.focus.${props.session.focus}`) }} ·
            {{ t('program.session.minutes', { minutes: props.session.minutes }) }}
          </p>
        </div>
        <AdviceButton
          :topic="{ kind: AdviceTopicKind.Session, sessionId: props.session.id }"
          :label="`${formatDate(props.session.date, props.locale)} · ${t(`program.focus.${props.session.focus}`)}`"
        />
      </header>
      <footer class="flex flex-col gap-2">
        <p
          v-if="props.progress === SessionProgress.Done"
          class="text-base font-semibold text-text"
          data-testid="session-slide-done"
        >
          {{ t('program.session.action.done') }}
        </p>
        <RouterLink
          v-slot="{ navigate }"
          custom
          :to="{ name: RouteName.SessionDetail, params: { sessionId: props.session.id } }"
        >
          <Button
            block
            :aria-describedby="headingId"
            data-testid="session-slide-open"
            @click="navigate"
          >
            {{
              props.progress === SessionProgress.Done
                ? t('sessionTab.review')
                : t(`program.session.action.${props.progress ?? SessionProgress.NotStarted}`)
            }}
          </Button>
        </RouterLink>
      </footer>
    </div>
  </Card>
</template>
