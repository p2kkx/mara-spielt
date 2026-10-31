<script lang="ts">
  import { LETTERS, getLetter } from '../content/letters'
  import { createAudio, browserAudioDeps } from '../core/audio/audio'

  // Developer page for adults: listen to every letter's name, sound and full sentence.
  const audio = createAudio({ ...browserAudioDeps(), baseUrl: import.meta.env.BASE_URL, locale: 'de' })

  function sentence(letter: string): string[] {
    const e = getLetter(letter)
    return [
      'phrase.this_is_the',
      `letter.${letter}.name`,
      ...(e.sound ? [`letter.${letter}.sound`] : []),
      'phrase.as_in',
      `word.${e.examples[0].word}`,
    ]
  }

  async function play(keys: string[]) {
    await audio.unlock()
    await audio.speak(keys)
  }
</script>

<main>
  <h1>Sound check (adults only)</h1>
  <p>Listen to each letter. Tell the developer which sounds sound wrong; they get retuned in <code>words.json</code>.</p>
  <table>
    <thead><tr><th>Letter</th><th>Name</th><th>Sound</th><th>Sentence</th></tr></thead>
    <tbody>
      {#each LETTERS as l}
        {@const e = getLetter(l)}
        <tr>
          <th>{l}</th>
          <td><button onclick={() => play([`letter.${l}.name`])}>▶ {e.name}</button></td>
          <td>
            {#if e.sound}
              <button onclick={() => play([`letter.${l}.sound`])}>▶ {e.sound}</button>
            {:else}–{/if}
          </td>
          <td><button onclick={() => play(sentence(l))}>▶ {e.examples[0].word}</button></td>
        </tr>
      {/each}
    </tbody>
  </table>
</main>

<style>
  main { font-family: system-ui, sans-serif; max-width: 48rem; margin: 1rem auto; padding: 0 1rem; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border-bottom: 1px solid #ddd; padding: 0.3rem 0.5rem; text-align: left; }
  button { font-size: 1rem; padding: 0.25rem 0.6rem; cursor: pointer; }
</style>
