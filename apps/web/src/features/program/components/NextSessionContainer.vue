<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { i18n } from '../../../i18n.ts';
import { useRouter } from 'vue-router';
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

/** The Session to do next: the first one not done (the last one when every Session is done). */
const next = computed(() =>
  phase.value === ProgramPhase.Ready ? sessions.value[index.value] : undefined,
);

onMounted(load);
</script>

<template>
  <section v-if="next" class="flex flex-col gap-2" data-testid="next-session">
    <h2 class="text-base font-semibold text-text-muted">{{ t('today.upNext') }}</h2>
    <SessionSlide :session="next" :locale="locale" :progress="progress[next.id]" />
  </section>
  <ProgramGate
    v-else-if="phase === ProgramPhase.Failed"
    :phase="phase"
    :message-key="messageKey"
    @retry="load"
  />
</template>
