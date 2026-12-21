package com.project.casino.mapper;

import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.*;

public interface SecretKeyMapper {
    @Select("SELECT user_id FROM users WHERE user_id=#{userId} FOR UPDATE")
    Long lockUser(@Param("userId") Long userId);

    @Select("SELECT i.item_code FROM user_inventory v JOIN items i ON i.item_id=v.item_id WHERE v.user_id=#{userId} AND i.slot_type='SECRET_KEY' AND i.is_active=1")
    List<String> ownedKeys(@Param("userId") Long userId);

    @Select("SELECT i.item_code AS itemCode,i.item_name AS itemName,i.slot_type AS slotType,v.is_equipped AS equipped FROM user_inventory v JOIN items i ON i.item_id=v.item_id WHERE v.user_id=#{userId} AND i.is_active=1 AND i.slot_type<>'SECRET_KEY' ORDER BY i.item_name")
    List<Map<String,Object>> inventory(@Param("userId") Long userId);

    @Select("SELECT COUNT(*) FROM secret_key_fragments WHERE user_id=#{userId} AND key_code=#{keyCode}")
    int countFragments(@Param("userId") Long userId, @Param("keyCode") String keyCode);

    @Select("SELECT COUNT(*) FROM secret_key_fragments WHERE user_id=#{userId} AND earned_date=#{day}")
    int countToday(@Param("userId") Long userId, @Param("day") String day);

    @Insert("INSERT IGNORE INTO secret_key_fragments(user_id,earned_date,key_code) VALUES(#{userId},#{day},#{keyCode})")
    int earnFragment(@Param("userId") Long userId, @Param("day") String day, @Param("keyCode") String keyCode);

    @Insert("INSERT IGNORE INTO user_inventory(user_id,item_id,is_equipped) SELECT #{userId},item_id,0 FROM items WHERE item_code=#{keyCode} AND slot_type='SECRET_KEY' AND is_active=1")
    int craftKey(@Param("userId") Long userId, @Param("keyCode") String keyCode);

    String DAY_START = "TIMESTAMPADD(MINUTE,TIMESTAMPDIFF(MINUTE,UTC_TIMESTAMP(),CURRENT_TIMESTAMP())-540,CAST(DATE(TIMESTAMPADD(HOUR,9,UTC_TIMESTAMP())) AS DATETIME))";
    @Select("SELECT COUNT(DISTINCT code) FROM (SELECT r.game_code AS code FROM bets b JOIN game_rounds r ON r.round_id=b.round_id WHERE b.user_id=#{userId} AND b.status IN ('WON','LOST','PUSH') AND r.status='SETTLED' AND r.settled_at >= " + DAY_START + " AND r.settled_at < DATE_ADD(" + DAY_START + ", INTERVAL 1 DAY) UNION ALL SELECT 'DICE' FROM chip_transactions t WHERE t.user_id=#{userId} AND t.ref_type='DICE_SETTLEMENT' AND t.tx_type IN ('WIN','LOSS') AND t.created_at >= " + DAY_START + " AND t.created_at < DATE_ADD(" + DAY_START + ", INTERVAL 1 DAY)) completed")
    int distinctGames(@Param("userId") Long userId);
}
