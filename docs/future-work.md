# Future work

These are candidates, not committed APIs or an implementation order.

## Effects and cleanup

- Explore synchronous effect handling, resumption and cleanup before choosing a
  public interface. See [the exploration plan](effects-design.md).

## Generators

- `repeat:` currently returns an Array. A later version may return a generator
  instead. That change would be a breaking change: callers that send Array
  messages to the result, display it with `print`, `dump`, or `inspect`,
  inspect it during macro evaluation, pass it as a `perform:withArguments:`
  argument Array, or pass it to JavaScript as an Array would need to
  materialize the generator first. Record the change with migration
  instructions before it ships. See [ADR-57](adr/0057-value-repetition.md).
