<script setup lang="ts">
import { Button, ButtonType, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { computed, onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, useRouter } from 'vue-router';
import { RoutePath } from '../../../enums/route-path.ts';
import { useFoodDislikes } from '../composables/useFoodDislikes.ts';
import { FoodDislikesStatus } from '../enums/food-dislikes-status.ts';
import DislikeField from './DislikeField.vue';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const flow = useFoodDislikes({ onNavigate: (path) => void router.replace(path) });
const { status, dislikes, text, messageKey, saving } = flow;
const editable = computed(
  () =>
    status.value === FoodDislikesStatus.Ready ||
    status.value === FoodDislikesStatus.Saving ||
    status.value === FoodDislikesStatus.Saved ||
    status.value === FoodDislikesStatus.SaveFailed,
);

onMounted(flow.load);
</script>

<template>
  <section class="flex flex-col gap-4">
    <h1 :id="headingId" class="text-xl font-semibold">{{ t('settings.food.title') }}</h1>
    <p class="text-base text-text-muted">{{ t('settings.food.intro') }}</p>
    <p
      v-if="status === FoodDislikesStatus.Loading"
      role="status"
      class="text-base text-text-muted"
      data-testid="food-loading"
    >
      {{ t('settings.food.loading') }}
    </p>
    <div
      v-else-if="status === FoodDislikesStatus.LoadFailed"
      class="flex flex-col gap-2"
      data-testid="food-failed"
    >
      <p role="alert" class="text-base text-text">{{ t('settings.food.loadFailed') }}</p>
      <Button :variant="ButtonVariant.Secondary" @click="flow.load">
        {{ t('settings.food.retry') }}
      </Button>
    </div>
    <p
      v-else-if="status === FoodDislikesStatus.Locked"
      class="text-base text-text"
      data-testid="food-locked"
    >
      {{ t('settings.food.locked') }}
      <RouterLink :to="RoutePath.Meals" class="font-medium text-accent underline">
        {{ t('settings.food.openMeals') }}
      </RouterLink>
    </p>
    <p
      v-else-if="status === FoodDislikesStatus.Off"
      class="text-base text-text"
      data-testid="food-off"
    >
      {{ t('settings.food.off') }}
    </p>
    <Card v-else-if="editable" :as="CardElement.Section" :labelled-by="headingId">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="flow.save">
        <DislikeField v-model="text" :dislikes="dislikes" @add="flow.add" @remove="flow.remove" />
        <p v-if="messageKey" role="alert" class="text-base text-text" data-testid="food-message">
          {{ t(messageKey) }}
        </p>
        <p
          v-else-if="status === FoodDislikesStatus.Saved"
          role="status"
          class="text-base text-text"
          data-testid="food-saved"
        >
          {{ t('settings.food.saved') }}
        </p>
        <Button :type="ButtonType.Submit" :disabled="saving" data-testid="food-save">
          {{ t('settings.food.save') }}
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
