<script setup lang="ts">
import { Button, ButtonVariant } from '@stamina/ui-button';
import { Card, CardElement } from '@stamina/ui-card';
import { onMounted, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useInstallGuide } from '../composables/useInstallGuide.ts';
import { INSTALL_GUIDE_REASONS, INSTALL_GUIDE_STEPS, SHARE_ICON_PATHS } from '../config.ts';
import { InstallGuideStep } from '../enums/install-guide-step.ts';

const { t } = useI18n();
const router = useRouter();
const headingId = useId();
const guide = useInstallGuide({ onNavigate: (path) => void router.replace(path) });

onMounted(guide.check);
</script>

<template>
  <div class="flex flex-col gap-6">
    <Card :as="CardElement.Section" :labelled-by="headingId" data-testid="install-guide">
      <div class="flex flex-col gap-4">
        <h1 :id="headingId" class="text-xl font-semibold">{{ t('installGuide.title') }}</h1>
        <p class="text-base text-text">{{ t('installGuide.intro') }}</p>
        <ul class="list-disc pl-6 text-base text-text">
          <li v-for="reason in INSTALL_GUIDE_REASONS" :key="reason" class="mb-1">
            {{ t(`installGuide.why.${reason}`) }}
          </li>
        </ul>
        <ol class="list-decimal pl-6 text-base text-text">
          <li
            v-for="step in INSTALL_GUIDE_STEPS"
            :key="step"
            class="mb-3"
            :data-testid="`install-step-${step}`"
          >
            <span class="inline-flex items-center gap-2">
              {{ t(`installGuide.steps.${step}`) }}
              <svg
                v-if="step === InstallGuideStep.Share"
                aria-hidden="true"
                viewBox="0 0 24 24"
                class="size-6 shrink-0 text-accent"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path :d="SHARE_ICON_PATHS.box" />
                <path :d="SHARE_ICON_PATHS.arrow" />
              </svg>
            </span>
          </li>
        </ol>
      </div>
    </Card>
    <div class="flex flex-col gap-2">
      <Button block data-testid="install-done" @click="guide.done">
        {{ t('installGuide.done') }}
      </Button>
      <Button
        block
        :variant="ButtonVariant.Secondary"
        data-testid="install-skip"
        @click="guide.skip"
      >
        {{ t('installGuide.skip') }}
      </Button>
    </div>
  </div>
</template>
