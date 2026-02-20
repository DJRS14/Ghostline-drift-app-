class MonotonicClock {
  static final MonotonicClock _instance = MonotonicClock._();
  factory MonotonicClock() => _instance;
  MonotonicClock._();

  double _start = 0;
  bool _started = false;

  void start() {
    _start = DateTime.now().millisecondsSinceEpoch / 1000.0;
    _started = true;
  }

  double get now => !_started ? 0 : DateTime.now().millisecondsSinceEpoch / 1000.0 - _start;
  void reset() {
    _started = false;
    _start = 0;
  }
}
