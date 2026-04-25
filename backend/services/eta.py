import math


def compute_eta_minutes(
    people_ahead_party_sum: int,
    avg_table_time_minutes: int,
    table_count: int,
) -> int:
    """
    ETA = (people_ahead × avg_time) / tables — per PRD.
    people_ahead is the sum of party sizes strictly ahead in FIFO order.
    """
    if table_count < 1:
        table_count = 1
    if people_ahead_party_sum <= 0:
        return 0
    raw = (people_ahead_party_sum * avg_table_time_minutes) / table_count
    return max(0, int(math.ceil(raw)))
