package com.project.casino.controller;
import java.util.*;import javax.servlet.http.HttpSession;import org.springframework.beans.factory.annotation.Autowired;import org.springframework.web.bind.annotation.*;import com.project.casino.common.*;import com.project.casino.service.game.poker.PokerTableService;
@RestController @RequestMapping("/api/poker") public class PokerController {
 @Autowired private PokerTableService tables;
 private long number(Map<String,Object>b,String k){Object v=b.get(k);if(!(v instanceof Number)||((Number)v).doubleValue()!=((Number)v).longValue())throw new IllegalArgumentException("Integer "+k+" required");return ((Number)v).longValue();}
 @PostMapping("/join") public ApiResponse<Object> join(HttpSession s,@RequestBody(required=false) Map<String,Object>b){Integer seat=null;if(b!=null&&b.containsKey("preferredSeat")){long n=number(b,"preferredSeat");if(n<1||n>8)throw new IllegalArgumentException("Invalid seat");seat=(int)n;}return ApiResponse.ok(tables.join(AuthHelper.getLoginUserId(s),seat));}
 @GetMapping("/spectate") public ApiResponse<Object> spectate(HttpSession session) {
  AuthHelper.getLoginUserId(session);
  return ApiResponse.ok(tables.spectate());
 }
 @GetMapping("/rooms/{room}/state") public ApiResponse<Object> state(@PathVariable("room") Long room,HttpSession s){return ApiResponse.ok(tables.state(room,AuthHelper.getLoginUserId(s)));}
 @PostMapping("/rooms/{room}/ready") public ApiResponse<Object> ready(@PathVariable("room")Long room,@RequestBody Map<String,Object>b,HttpSession s){if(!(b.get("ready") instanceof Boolean))throw new IllegalArgumentException("Boolean ready required");return ApiResponse.ok(tables.ready(room,AuthHelper.getLoginUserId(s),(Boolean)b.get("ready")));}
 @PostMapping("/rooms/{room}/actions") public ApiResponse<Object> action(@PathVariable("room")Long room,@RequestBody Map<String,Object>b,HttpSession s){if(!(b.get("action")instanceof String)||!(b.get("requestId")instanceof String))throw new IllegalArgumentException("Action and requestId required");return ApiResponse.ok(tables.action(room,AuthHelper.getLoginUserId(s),number(b,"roundId"),(String)b.get("action"),number(b,"amount"),number(b,"version"),(String)b.get("requestId")));}
 @PostMapping("/rooms/{room}/leave") public ApiResponse<Object> leave(@PathVariable("room")Long room,HttpSession s){tables.leave(room,AuthHelper.getLoginUserId(s));return ApiResponse.ok(Collections.singletonMap("left",true));}
}
