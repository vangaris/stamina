<script setup lang="ts">
import { AdviceTopicKind } from '@stamina/contracts';
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card } from '@stamina/ui-card';
import { Carousel } from '@stamina/ui-carousel';
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { i18n } from '../../../i18n.ts';
import { AdviceButton } from '../../advice/index.ts';
import { useSessionsTab } from '../composables/useSessionsTab.ts';
import { ProgramPhase } from '../enums/program-phase.ts';
import ProgramGate from './ProgramGate.vue';
import SessionSlide from './SessionSlide.vue';

const { t } = useI18n();
const { locale } = i18n.global;
const router = useRouter();
const { phase, messageKey, progress, sessions, index, load } = useSessionsTab({
  onNavigate: (path) => void router.replace(path),
});

onMounted(load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-2xl font-medium text-text">{{ t('sessionTab.title') }}</h1>
      <AdviceButton :topic="{ kind: AdviceTopicKind.Plan }" :label="t('advice.topic.plan')" />
    </div>
    <Carousel
      v-if="phase === ProgramPhase.Ready && sessions.length > 0"
      v-model="index"
      :count="sessions.length"
      :label="t('sessionTab.carousel')"
      :previous-label="t('sessionTab.previous')"
      :next-label="t('sessionTab.next')"
      :slide-label="(position, total) => t('sessionTab.slide', { position: position + 1, total })"
    >
      <template #slide="{ index: position }">
        <SessionSlide
          v-if="sessions[position]"
          :session="sessions[position]"
          :locale="locale"
          :progress="progress[sessions[position].id]"
        />
      </template>
    </Carousel>
    <Card v-else-if="phase === ProgramPhase.Unavailable">
      <p class="text-base text-text" data-testid="sessions-empty">
        {{ messageKey ? t(messageKey) : '' }}
      </p>
    </Card>
    <ProgramGate
      v-else-if="phase !== ProgramPhase.Ready"
      :phase="phase"
      :message-key="messageKey"
      @retry="load"
    />
    <Button :variant="ButtonVariant.Secondary" block @click="router.push(RoutePath.Week)">
      {{ t('week.title') }}
    </Button>
  </section>
</template>
