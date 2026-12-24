package com.project.casino.service;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExternalGameStatsService {
    private final JdbcTemplate jdbc;
    private final RankService ranks;

    public ExternalGameStatsService(javax.sql.DataSource dataSource, RankService ranks) {
        this.jdbc = new JdbcTemplate(dataSource);
        this.ranks = ranks;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean record(String eventId, long userId, String gameCode, String variant, long wagered, long payout) {
        try {
            jdbc.update("INSERT INTO external_game_results"
                    + " (event_id, user_id, game_code, variant, wagered, payout)"
                    + " VALUES (?, ?, ?, ?, ?, ?)",
                    eventId, userId, gameCode, variant, wagered, payout);
        } catch (DuplicateKeyException duplicate) {
            return false;
        }
        ranks.recordGameStat(userId, gameCode, wagered, payout, payout > wagered);
        return true;
    }
}
