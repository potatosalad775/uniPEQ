<!--
	The two lists an EQ profile is switched from, one under the other: what the device holds (the
	grid of its presets) and what is saved in the app. Always in view in the sidebar's "EQ profiles"
	tab; one tap away in the profile switcher's sheet on a phone. With no device, or one with a
	single memory, only the app's list.
-->
<script lang="ts">
	import DeviceProfiles from '#lib/components/device/DeviceProfiles.svelte';
	import SavedProfiles from './SavedProfiles.svelte';

	let {
		onPick
	}: { /** A profile was picked: the sheet this is in closes. */ onPick?: () => void } = $props();
</script>

<div class="flex flex-col gap-5">
	<DeviceProfiles {onPick} />
	<SavedProfiles {onPick} />
</div>
