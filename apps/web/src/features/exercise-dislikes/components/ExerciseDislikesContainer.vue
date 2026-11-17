<script setup lang="ts">
import { MAX_EXERCISE_DISLIKES } from '@stamina/domain';
import { Locale } from '@stamina/i18n';
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { TextField, TextFieldType } from '@stamina/ui-text-field';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { EXERCISE_SEARCH_MAX_LENGTH } from '../config.ts';
import { useExerciseDislikes } from '../composables/useExerciseDislikes.ts';
import { ExerciseDislikesStatus } from '../enums/exercise-dislikes-status.ts';
import ExercisePicker from './ExercisePicker.vue';

const { t, locale } = useI18n();
const router = useRouter();
const headingId = useId();
const flow = useExerciseDislikes({
  onNavigate: (path) => void router.replace(path),
  locale: () => (locale.value === Locale.El ? Locale.El : Locale.En),
});
const { status, visible, query, selected, full, messageKey, saving } = flow;
const editable = computed(
  () =>
    status.value === ExerciseDislikesStatus.Ready ||
    status.value === ExerciseDislikesStatus.Saving ||
    status.value === ExerciseDislikesStatus.Saved ||
    status.value === ExerciseDislikesStatus.SaveFailed,
);

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.exercises.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.exercises.intro') }}</p>
    <p
      v-if="status === ExerciseDislikesStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="exercises-loading"
    >
      {{ t('settings.exercises.loading') }}
    </p>
    <div
      v-else-if="status === ExerciseDislikesStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="exercises-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('settings.exercises.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="flow.load">
        {{ t('settings.exercises.retry') }}
      </Button>
    </div>
    <Card v-else-if="editable" :as="CardElement.Section" :labelled-by="headingId">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="flow.save">
        <TextField
          v-model="query"
          :label="t('settings.exercises.search')"
          :type="TextFieldType.Search"
          :maxlength="EXERCISE_SEARCH_MAX_LENGTH"
          autocomplete="off"
          data-testid="exercise-search"
        />
        <p class="text-sm text-text-muted" data-testid="exercises-count">
          {{
            t('settings.exercises.count', { count: selected.length, max: MAX_EXERCISE_DISLIKES })
          }}
        </p>
        <ExercisePicker
          :options="visible"
          :selected="selected"
          :full="full"
          @toggle="flow.toggle"
        />
        <p
          v-if="messageKey"
          role="alert"
          class="text-base text-text"
          data-testid="exercises-message"
        >
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="status === ExerciseDislikesStatus.Saved"
          role="status"
          class="text-base text-text"
          data-testid="exercises-saved"
        >
          {{ t('settings.exercises.saved') }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="exercises-save">
          {{ t('settings.exercises.save') }}
        </Button>
      </form>
    </Card>
    <RouterLink
      :to="RoutePath.Settings"
      class="inline-block text-base font-medium text-accent underline"
    >
      {{ t('settings.back') }}
    </RouterLink>
  </section>
</template>
